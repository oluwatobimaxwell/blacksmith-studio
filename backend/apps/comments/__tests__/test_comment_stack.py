"""Backend coverage for the new comment stack.

Grouped in one module so a fresh test file syncs into the Docker
bind-mount cleanly (multiple new files at once trip the sync quirk).
Split later if any class outgrows its neighbours.
"""

from __future__ import annotations

import re
from unittest.mock import MagicMock, patch
from uuid import uuid4

from django.contrib.contenttypes.models import ContentType
from django.test import TestCase
from django.utils import timezone

from apps.ai.__tests__._stand_in_team import StandInTeam
from apps.ai.agent_registry import agent_registry
from apps.sprints.models import Task

from apps.comments.models import Comment
from apps.comments.services import CommentService
from apps.comments.services.comment_service import PostResult
from apps.comments.services.reply import AgentReplyRunner
from apps.comments.services.reply.prompt_builder import ReplyPromptBuilder
from apps.comments.services.routing import TargetPicker
from apps.comments.subjects import (
    SubjectNotFound,
    SubjectRegistry,
    UnknownSubjectType,
    subjects as global_registry,
)
from apps.comments.__tests__._factories import (
    make_project,
    make_sprint,
    make_task,
    make_task_comment,
    make_user,
)


# ─────────────────────────────────────────────────────────────
#   Model + registry
# ─────────────────────────────────────────────────────────────

class CommentModelTests(TestCase):
    def test_should_persist_a_comment_with_generic_subject_link(self) -> None:
        user = make_user()
        task = make_task(make_sprint(make_project(user)))
        comment = make_task_comment(task, body='hi', author=user)

        self.assertEqual(comment.subject_type_id, ContentType.objects.get_for_model(Task).id)
        self.assertEqual(comment.subject_id, task.id)
        self.assertEqual(comment.subject, task)
        self.assertFalse(comment.is_deleted)

    def test_should_flag_soft_deleted_rows(self) -> None:
        user = make_user()
        task = make_task(make_sprint(make_project(user)))
        comment = make_task_comment(task, body='x', author=user)
        Comment.objects.filter(id=comment.id).update(deleted_at=timezone.now())
        comment.refresh_from_db()

        self.assertTrue(comment.is_deleted)


class SubjectRegistryTests(TestCase):
    def test_should_resolve_a_registered_slug_via_the_bound_resolver(self) -> None:
        r = SubjectRegistry()
        marker = object()
        r.register('widget', lambda _id: marker, model=Task)

        self.assertIs(r.resolve('widget', uuid4()), marker)

    def test_should_raise_unknown_when_slug_is_missing(self) -> None:
        r = SubjectRegistry()
        with self.assertRaises(UnknownSubjectType):
            r.resolve('ghost', uuid4())

    def test_should_raise_not_found_when_resolver_returns_none(self) -> None:
        r = SubjectRegistry()
        r.register('widget', lambda _id: None, model=Task)
        with self.assertRaises(SubjectNotFound):
            r.resolve('widget', uuid4())

    def test_should_expose_content_type_for_registered_model(self) -> None:
        r = SubjectRegistry()
        r.register('task-x', lambda _id: None, model=Task)

        self.assertEqual(
            r.content_type('task-x'),
            ContentType.objects.get_for_model(Task),
        )


class TaskSubjectRegistrationTests(TestCase):
    """The sprints app's `ready()` hook registers `task` on import.
    We verify the global registry sees it here rather than in
    SubjectRegistry unit tests so the two concerns stay separate."""

    def test_should_have_task_slug_registered_on_the_global_registry(self) -> None:
        self.assertIn('task', global_registry.slugs())

    def test_should_resolve_a_task_id_into_a_subject(self) -> None:
        user = make_user()
        task = make_task(make_sprint(make_project(user)))
        subject = global_registry.resolve('task', task.id)

        self.assertEqual(subject.display_name(), f'Task: {task.title}')
        self.assertIn('You are replying to a comment on a task.', subject.context_brief())
        self.assertEqual(subject.project().pk, task.sprint.project.pk)


# ─────────────────────────────────────────────────────────────
#   TargetPicker
# ─────────────────────────────────────────────────────────────

class TargetPickerTests(StandInTeam, TestCase):
    """Precedence: override → @mention → router pick → assigned."""

    def _picker(self, *, router_slug: str | None = None):
        router = MagicMock()
        decision = MagicMock()
        decision.slug = router_slug or ''
        from apps.ai.services.agent_router import RoutingVia
        decision.via = RoutingVia.LLM if router_slug else RoutingVia.UNROUTABLE
        router.route.return_value = decision
        return TargetPicker(router=router), router

    def _subject(
        self, *, candidates=None, mention_pool=None, assigned='',
    ):
        subject = MagicMock()
        subject.agent_candidates.return_value = candidates or ['naledi']
        subject.mention_pool.return_value = mention_pool or set(agent_registry.teammates)
        subject.assigned_agent_slug.return_value = assigned
        subject.display_name.return_value = 'Task: X'
        subject.project.return_value = None
        return subject

    def _comment(self, body='body'):
        return MagicMock(body=body, author_user=None)

    def test_should_prefer_explicit_override_over_everything_else(self) -> None:
        picker, router = self._picker(router_slug='maya')
        subject = self._subject(assigned='naledi')
        slug = picker.pick(
            subject=subject, comment=self._comment('@maya hi'),
            override='lars',
        )
        self.assertEqual(slug, 'lars')
        router.route.assert_not_called()

    def test_should_ignore_override_when_it_is_not_in_the_mention_pool(self) -> None:
        picker, _ = self._picker(router_slug='maya')
        subject = self._subject(
            mention_pool={'naledi'}, candidates=['maya'],
        )
        slug = picker.pick(
            subject=subject, comment=self._comment('normal body'),
            override='lars',
        )
        # Override rejected → falls through to router.
        self.assertEqual(slug, 'maya')

    def test_should_pick_the_first_mention_when_present(self) -> None:
        picker, router = self._picker()
        subject = self._subject(candidates=['naledi'])
        slug = picker.pick(
            subject=subject, comment=self._comment('hey @maya thoughts?'),
        )
        self.assertEqual(slug, 'maya')
        router.route.assert_not_called()

    def test_should_fall_through_to_the_router_when_no_mention_hits(self) -> None:
        picker, router = self._picker(router_slug='naledi')
        subject = self._subject(candidates=['naledi'], assigned='')
        slug = picker.pick(
            subject=subject, comment=self._comment('nothing pinged'),
        )
        self.assertEqual(slug, 'naledi')
        router.route.assert_called_once()

    def test_should_fall_through_to_assigned_slug_when_router_bails(self) -> None:
        picker, router = self._picker(router_slug=None)
        subject = self._subject(candidates=['naledi'], assigned='lars')
        slug = picker.pick(
            subject=subject, comment=self._comment('random'),
        )
        self.assertEqual(slug, 'lars')
        router.route.assert_called_once()

    def test_should_return_none_when_nothing_matches(self) -> None:
        picker, _ = self._picker(router_slug=None)
        subject = self._subject(candidates=[], assigned='')
        slug = picker.pick(subject=subject, comment=self._comment('drift'))
        self.assertIsNone(slug)


# ─────────────────────────────────────────────────────────────
#   CommentService (sync facade)
# ─────────────────────────────────────────────────────────────

class CommentServiceTests(StandInTeam, TestCase):
    def setUp(self) -> None:
        self.user = make_user()
        self.task = make_task(
            make_sprint(make_project(self.user), agent_slugs=['naledi']),
        )
        self.subject = global_registry.resolve('task', self.task.id)
        self.subject_ct = ContentType.objects.get_for_model(Task)

    def _service(self, *, picked_slug: str | None, reply_text: str = 'ok') -> CommentService:
        picker = MagicMock()
        picker.pick.return_value = picked_slug
        runner = MagicMock()
        runner.run.return_value = reply_text
        return CommentService(picker=picker, runner=runner)

    def test_should_persist_user_comment_and_return_agent_reply(self) -> None:
        service = self._service(picked_slug='naledi', reply_text='sure — will look')

        result = service.post_comment(
            subject=self.subject,
            subject_type=self.subject_ct,
            subject_id=self.task.id,
            author=self.user,
            body='ping naledi',
        )

        self.assertIsInstance(result, PostResult)
        self.assertEqual(result.comment.body, 'ping naledi')
        self.assertEqual(result.comment.author_user, self.user)
        self.assertIsNotNone(result.agent_reply)
        self.assertEqual(result.agent_reply.body, 'sure — will look')
        self.assertEqual(result.agent_reply.author_agent_slug, 'naledi')
        # Both rows persisted with the same subject key.
        self.assertEqual(
            Comment.objects.filter(subject_id=self.task.id).count(), 2,
        )

    def test_should_return_none_agent_reply_when_no_target(self) -> None:
        service = self._service(picked_slug=None)
        result = service.post_comment(
            subject=self.subject,
            subject_type=self.subject_ct,
            subject_id=self.task.id,
            author=self.user,
            body='just musing',
        )
        self.assertIsNone(result.agent_reply)
        self.assertEqual(
            Comment.objects.filter(subject_id=self.task.id).count(), 1,
        )

    def test_should_swallow_empty_agent_turn_without_persisting_a_reply(
        self,
    ) -> None:
        """When the runner returns `''` (empty output, provider crash,
        tool loop exhausted), the service must NOT persist a phantom
        agent comment."""
        service = self._service(picked_slug='naledi', reply_text='')
        result = service.post_comment(
            subject=self.subject,
            subject_type=self.subject_ct,
            subject_id=self.task.id,
            author=self.user,
            body='ping naledi',
        )
        self.assertIsNone(result.agent_reply)
        self.assertEqual(
            Comment.objects.filter(subject_id=self.task.id).count(), 1,
        )

    def test_should_pass_recent_history_to_the_runner(self) -> None:
        make_task_comment(
            self.task, body='earlier', author=self.user, minutes_ago=5,
        )
        service = self._service(picked_slug='naledi', reply_text='k')

        service.post_comment(
            subject=self.subject,
            subject_type=self.subject_ct,
            subject_id=self.task.id,
            author=self.user,
            body='latest',
        )

        call = service._runner.run.call_args
        history = call.kwargs['history']
        self.assertEqual([c.body for c in history], ['earlier'])


# ─────────────────────────────────────────────────────────────
#   ReplyPromptBuilder — what the agent is told about time
# ─────────────────────────────────────────────────────────────

class ReplyPromptBuilderTests(TestCase):
    def setUp(self) -> None:
        self.user = make_user()
        self.task = make_task(make_sprint(make_project(self.user)))
        self.builder = ReplyPromptBuilder()

    def test_should_age_each_history_line_against_the_new_comment(self) -> None:
        earlier = make_task_comment(
            self.task, body='first pass is up', author=self.user,
            minutes_ago=3 * 24 * 60 + 60,
        )
        triggering = make_task_comment(
            self.task, body='any thoughts?', author=self.user,
        )

        message = self.builder.build_user_message(
            history=[earlier], triggering=triggering,
        )

        self.assertRegex(
            message, re.compile(r'^\[Tobi, 3 days ago\]: first pass is up$', re.M),
        )
        self.assertIn('with how long ago each was posted', message)


# ─────────────────────────────────────────────────────────────
#   AgentReplyRunner — one turn, mocked provider
# ─────────────────────────────────────────────────────────────

class AgentReplyRunnerTests(StandInTeam, TestCase):
    def setUp(self) -> None:
        self.user = make_user()
        self.task = make_task(make_sprint(make_project(self.user)))
        self.subject = global_registry.resolve('task', self.task.id)
        self.triggering = make_task_comment(
            self.task, body='what next?', author=self.user,
        )

    def _fake_provider(self, *, text: str) -> MagicMock:
        provider = MagicMock()
        response = MagicMock()
        response.stop_reason = 'end_turn'
        response.content_blocks = [{'type': 'text', 'text': text}]
        provider.generate.return_value = response
        return provider

    def _stub_metered_turn(self, provider: MagicMock):
        class _CM:
            def __enter__(self_inner):
                return provider

            def __exit__(self_inner, *_):
                return False

        return _CM()

    @patch('apps.ai.framework.models.base.AIModel.metered_turn')
    def test_should_return_the_provider_text_on_a_single_turn(
        self, metered_turn,
    ) -> None:
        provider = self._fake_provider(text='hello there')
        metered_turn.return_value = self._stub_metered_turn(provider)

        runner = AgentReplyRunner()
        agent = agent_registry.get('naledi')()

        text = runner.run(
            agent=agent,
            subject=self.subject,
            triggering=self.triggering,
            history=[],
        )
        self.assertEqual(text, 'hello there')

    @patch('apps.ai.framework.models.base.AIModel.metered_turn')
    def test_should_hand_the_provider_the_clock_and_the_aged_thread(
        self, metered_turn,
    ) -> None:
        provider = self._fake_provider(text='on it')
        metered_turn.return_value = self._stub_metered_turn(provider)
        earlier = make_task_comment(
            self.task, body='pushed a fix', author=self.user,
            minutes_ago=5 * 24 * 60 + 60,
        )

        AgentReplyRunner().run(
            agent=agent_registry.get('naledi')(),
            subject=self.subject,
            triggering=self.triggering,
            history=[earlier],
        )

        kwargs = provider.generate.call_args.kwargs
        self.assertIn('CURRENT TIME', kwargs['system'])
        self.assertIn('5 days ago]: pushed a fix', kwargs['messages'][0]['content'])

    @patch('apps.ai.framework.models.base.AIModel.metered_turn')
    def test_should_return_empty_string_when_provider_crashes(
        self, metered_turn,
    ) -> None:
        provider = MagicMock()
        provider.generate.side_effect = RuntimeError('boom')
        metered_turn.return_value = self._stub_metered_turn(provider)

        runner = AgentReplyRunner()
        text = runner.run(
            agent=agent_registry.get('naledi')(),
            subject=self.subject,
            triggering=self.triggering,
            history=[],
        )
        self.assertEqual(text, '')

    @patch('apps.ai.framework.models.base.AIModel.metered_turn')
    def test_should_return_empty_string_when_response_has_no_text(
        self, metered_turn,
    ) -> None:
        provider = self._fake_provider(text='')
        metered_turn.return_value = self._stub_metered_turn(provider)

        runner = AgentReplyRunner()
        text = runner.run(
            agent=agent_registry.get('naledi')(),
            subject=self.subject,
            triggering=self.triggering,
            history=[],
        )
        self.assertEqual(text, '')
