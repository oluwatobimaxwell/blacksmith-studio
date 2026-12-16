"""Service-layer tests for `AgentService` — conversation lifecycle only.

The full runner loop is covered by `apps/teammates/agents/em/tests.py`. These
tests just check that the façade builds conversations + participants
correctly and authorises by participation."""

from __future__ import annotations

from datetime import timedelta
from unittest.mock import patch

from django.test import TestCase
from django.utils import timezone

from apps.ai.__tests__._stand_in_team import StandInTeam
from apps.projects.models import Project
from apps.users.models import CustomUser

from apps.ai.agent_registry import UnknownAgentError
from apps.ai.models import (
    AgentRun,
    AgentRunStatus,
    Conversation,
    ConversationKind,
    ConversationParticipant,
    Message,
    MessageRole,
    ParticipantRole,
)
from apps.ai.services.agent_router import AgentRouter, RouterDecision
from apps.ai.services.agent_service import AgentService
from apps.ai.services.channel_routing import SLUG_GENERAL
from apps.ai.framework.runner import AgentRunner
from apps.ai.services.exceptions import (
    ConversationAccessDenied,
    MessageNotFound,
    RunNotResumable,
)


class _StubRouterProvider:
    """Test stub matching the `RouterProvider` protocol."""

    model = 'stub-haiku'

    def __init__(self, *, returns: str | None = None) -> None:
        self._returns = returns

    def decide(
        self,
        *,
        prompt: str,
        valid_slugs: list[str],
        usage_scope=None,
        usage_kind=None,
    ) -> RouterDecision:
        return RouterDecision(
            slug=self._returns or '',
            confidence=0.9, reason='stub',
            input_tokens=5, output_tokens=1,
        )


def _user_with_project(email: str) -> tuple[CustomUser, Project]:
    user = CustomUser.objects.create_user(
        email=email, password='hunter22', first_name=email.split('@')[0],
    )
    project = Project.objects.create(
        user=user,
        name='Lendkit',
        archetype='startup-senior',
        specialization='fullstack',
        setup_path='new',
    )
    return user, project


class StartConversationTests(StandInTeam, TestCase):
    def setUp(self) -> None:
        self.service = AgentService()
        self.user, self.project = _user_with_project('apprentice@example.com')

    def test_should_create_one_to_one_conversation_with_owner_and_agent(self) -> None:
        convo = self.service.start_conversation(
            user=self.user,
            kind=ConversationKind.ONE_TO_ONE,
            agent_slugs=['adaeze'],
            project_id=str(self.project.id),
        )
        self.assertEqual(convo.kind, ConversationKind.ONE_TO_ONE)
        self.assertEqual(convo.project_id, self.project.id)
        slugs = sorted(p.agent_slug for p in convo.participants.all())
        self.assertEqual(slugs, ['', 'adaeze'])
        owner = convo.participants.get(user=self.user)
        self.assertEqual(owner.role_in_convo, ParticipantRole.OWNER)
        self.assertEqual(AgentRun.objects.filter(conversation=convo).count(), 1)

    def test_should_reject_unknown_agent_slug(self) -> None:
        with self.assertRaises(UnknownAgentError):
            self.service.start_conversation(
                user=self.user,
                kind=ConversationKind.ONE_TO_ONE,
                agent_slugs=['definitely-not-real'],
                project_id=str(self.project.id),
            )

    def test_should_reject_project_owned_by_someone_else(self) -> None:
        other_user, other_project = _user_with_project('other@example.com')
        with self.assertRaises(ConversationAccessDenied):
            self.service.start_conversation(
                user=self.user,
                kind=ConversationKind.ONE_TO_ONE,
                agent_slugs=['adaeze'],
                project_id=str(other_project.id),
            )

    def test_should_create_channel_without_a_project(self) -> None:
        convo = self.service.start_conversation(
            user=self.user,
            kind=ConversationKind.CHANNEL,
            agent_slugs=['adaeze'],
            project_id=None,
            topic='Engineering team room',
        )
        self.assertEqual(convo.kind, ConversationKind.CHANNEL)
        self.assertIsNone(convo.project)
        self.assertEqual(convo.topic, 'Engineering team room')
        # Title auto-derives kebab-case from the topic.
        self.assertEqual(convo.title, 'engineering-team-room')
        self.assertEqual(convo.created_by_user, self.user)


class ListConversationsTests(StandInTeam, TestCase):
    def setUp(self) -> None:
        self.service = AgentService()
        self.user, self.project = _user_with_project('apprentice@example.com')

    def test_should_only_return_conversations_the_user_participates_in(self) -> None:
        # Their own:
        self.service.start_conversation(
            user=self.user,
            kind=ConversationKind.ONE_TO_ONE,
            agent_slugs=['adaeze'],
            project_id=str(self.project.id),
        )
        # Someone else's:
        other_user, other_project = _user_with_project('other@example.com')
        self.service.start_conversation(
            user=other_user,
            kind=ConversationKind.ONE_TO_ONE,
            agent_slugs=['adaeze'],
            project_id=str(other_project.id),
        )
        results = self.service.list_conversations(user=self.user)
        self.assertEqual(len(results), 1)

    def test_should_404_when_fetching_another_users_conversation(self) -> None:
        other_user, other_project = _user_with_project('other@example.com')
        other_convo = self.service.start_conversation(
            user=other_user,
            kind=ConversationKind.ONE_TO_ONE,
            agent_slugs=['adaeze'],
            project_id=str(other_project.id),
        )
        with self.assertRaises(ConversationAccessDenied):
            self.service.get_conversation(
                user=self.user, conversation_id=str(other_convo.id),
            )


class AutoSelectTargetTests(StandInTeam, TestCase):
    """Covers `AgentService._auto_select_target` — the seam where the
    multi-agent channel routing decision lives. The full LLM call is
    stubbed via `AgentRouter(provider=…)`."""

    def setUp(self) -> None:
        self.user, self.project = _user_with_project('apprentice@example.com')

    def _build_channel(self, agent_slugs: list[str]) -> Conversation:
        convo = Conversation.objects.create(
            kind=ConversationKind.CHANNEL,
            project=self.project,
            topic='Sprint planning',
            title='sprint-planning',
        )
        ConversationParticipant.objects.create(
            conversation=convo, user=self.user,
            role_in_convo=ParticipantRole.OWNER,
        )
        for slug in agent_slugs:
            ConversationParticipant.objects.create(
                conversation=convo, agent_slug=slug,
            )
            AgentRun.objects.create(conversation=convo, agent_slug=slug)
        return convo

    def test_should_return_explicit_target_unchanged(self) -> None:
        convo = self._build_channel(['adaeze', 'maya'])
        service = AgentService(
            router=AgentRouter(provider=_StubRouterProvider(returns='IGNORED')),
        )
        chosen = service._auto_select_target(
            user=self.user, conversation=convo, content='Hi',
            target_agent_slug='maya',
        )
        self.assertEqual(chosen, 'maya')

    def test_should_return_lone_agent_in_single_agent_conversation(self) -> None:
        convo = self._build_channel(['adaeze'])
        service = AgentService(
            router=AgentRouter(provider=_StubRouterProvider(returns='unused')),
        )
        chosen = service._auto_select_target(
            user=self.user, conversation=convo, content='Hi',
            target_agent_slug=None,
        )
        self.assertEqual(chosen, 'adaeze')

    def test_should_use_router_decision_when_multi_agent_channel(self) -> None:
        convo = self._build_channel(['adaeze', 'maya'])
        service = AgentService(
            router=AgentRouter(provider=_StubRouterProvider(returns='maya')),
        )
        chosen = service._auto_select_target(
            user=self.user, conversation=convo,
            content='How do I shard the orders table?',
            target_agent_slug=None,
        )
        self.assertEqual(chosen, 'maya')

    def test_should_fall_back_to_founder_when_router_returns_none(self) -> None:
        convo = self._build_channel(['adaeze', 'maya'])
        # Router returns garbage → validation rejects → service falls
        # back to the oldest AgentRun (`adaeze`, created first above).
        service = AgentService(
            router=AgentRouter(
                provider=_StubRouterProvider(returns='not-a-real-slug'),
            ),
        )
        chosen = service._auto_select_target(
            user=self.user, conversation=convo, content='Hi',
            target_agent_slug=None,
        )
        self.assertEqual(chosen, 'adaeze')

    def test_should_map_special_slugs_to_founder(self) -> None:
        """When the router picks the `general` / `needs_clarification`
        exits, the service routes to the founding agent — the same
        landing pad as a router failure, but logged."""
        convo = self._build_channel(['adaeze', 'maya'])
        service = AgentService(
            router=AgentRouter(
                provider=_StubRouterProvider(returns=SLUG_GENERAL),
            ),
        )
        chosen = service._auto_select_target(
            user=self.user, conversation=convo,
            content='Heads-up: standup moved to 11 today.',
            target_agent_slug=None,
        )
        self.assertEqual(chosen, 'adaeze')


class AddRemoveMemberTests(StandInTeam, TestCase):
    def setUp(self) -> None:
        self.service = AgentService()
        self.user, self.project = _user_with_project('apprentice@example.com')
        self.convo = self.service.start_conversation(
            user=self.user,
            kind=ConversationKind.CHANNEL,
            agent_slugs=['adaeze'],
            project_id=str(self.project.id),
            topic='Sprint planning',
        )

    def test_should_re_add_a_previously_removed_member_without_integrity_error(
        self,
    ) -> None:
        self.service.add_channel_member(
            user=self.user, conversation_id=str(self.convo.id),
            agent_slug='maya',
        )
        self.service.remove_channel_member(
            user=self.user, conversation_id=str(self.convo.id),
            agent_slug='maya',
        )
        self.service.add_channel_member(
            user=self.user, conversation_id=str(self.convo.id),
            agent_slug='maya',
        )

        runs = AgentRun.objects.filter(
            conversation=self.convo, agent_slug='maya',
        )
        self.assertEqual(runs.count(), 1)
        participants = ConversationParticipant.objects.filter(
            conversation=self.convo, agent_slug='maya',
        )
        self.assertEqual(participants.count(), 1)


class EnsureRunAcceptableTests(StandInTeam, TestCase):
    """The staleness escape hatch on `AgentRun.status == RUNNING`.

    Full `send_message` path is covered by the runner tests; here we
    exercise just the guard so a stuck run doesn't lock the
    conversation forever."""

    def setUp(self) -> None:
        self.service = AgentService()
        self.user, self.project = _user_with_project(
            'stuck@example.com',
        )
        self.convo = self.service.start_conversation(
            user=self.user,
            kind=ConversationKind.ONE_TO_ONE,
            agent_slugs=['adaeze'],
            project_id=str(self.project.id),
        )
        self.run = AgentRun.objects.get(conversation=self.convo)

    def _stamp_updated_at(self, when) -> None:
        # `updated_at` uses `auto_now`, so direct assignment on the
        # instance won't stick — force via `.update(...)`.
        AgentRun.objects.filter(pk=self.run.pk).update(updated_at=when)
        self.run.refresh_from_db()

    def _set_status(self, status: str) -> None:
        AgentRun.objects.filter(pk=self.run.pk).update(status=status)
        self.run.refresh_from_db()

    def test_should_accept_idle_run(self) -> None:
        self._set_status(AgentRunStatus.IDLE)
        # No raise, no side effect.
        self.service._ensure_run_acceptable(self.run)

    def test_should_accept_failed_run(self) -> None:
        # A previous turn errored — the user is retrying, which is
        # exactly what the runner recovers gracefully from.
        self._set_status(AgentRunStatus.FAILED)
        self.service._ensure_run_acceptable(self.run)

    def test_should_refuse_fresh_running_run(self) -> None:
        # A truly in-flight turn from a couple seconds ago — refuse so
        # the user can't double-fire and split the turn stream.
        self._set_status(AgentRunStatus.RUNNING)
        self._stamp_updated_at(timezone.now() - timedelta(seconds=5))
        with self.assertRaises(RunNotResumable):
            self.service._ensure_run_acceptable(self.run)
        self.run.refresh_from_db()
        # Fresh runs shouldn't get auto-recovered.
        self.assertEqual(self.run.status, AgentRunStatus.RUNNING)

    def test_should_recover_stale_running_run_and_proceed(self) -> None:
        self._set_status(AgentRunStatus.RUNNING)
        self._stamp_updated_at(timezone.now() - timedelta(minutes=30))
        self.service._ensure_run_acceptable(self.run)
        self.run.refresh_from_db()
        self.assertEqual(self.run.status, AgentRunStatus.FAILED)
        self.assertIn('Recovered', self.run.error_message)

    def test_should_refuse_completed_run(self) -> None:
        # `COMPLETED` is an explicit end — treat it as terminal even
        # if the row is old.
        self._set_status(AgentRunStatus.COMPLETED)
        self._stamp_updated_at(timezone.now() - timedelta(hours=1))
        with self.assertRaises(RunNotResumable):
            self.service._ensure_run_acceptable(self.run)


class RetryMessageTests(StandInTeam, TestCase):
    """Retrying a turn whose provider call failed after the user's
    message was already saved. The whole point is that it resumes that
    saved row — re-sending would leave a duplicate in the thread."""

    def setUp(self) -> None:
        self.service = AgentService()
        self.user, self.project = _user_with_project('retry@example.com')
        self.convo = self.service.start_conversation(
            user=self.user,
            kind=ConversationKind.ONE_TO_ONE,
            agent_slugs=['adaeze'],
            project_id=str(self.project.id),
        )
        self.run = AgentRun.objects.get(conversation=self.convo)
        AgentRun.objects.filter(pk=self.run.pk).update(
            status=AgentRunStatus.FAILED,
        )
        self.run.refresh_from_db()
        self.message = Message.objects.create(
            conversation=self.convo,
            role=MessageRole.USER,
            content_blocks=[{'type': 'text', 'text': 'the original ask'}],
            sender_user=self.user,
        )

    def _retry(self, **kwargs) -> Message:
        return self.service.retry_message(
            user=self.user,
            conversation_id=str(self.convo.id),
            message_id=str(self.message.id),
            **kwargs,
        )

    def test_should_not_create_a_second_user_message(self) -> None:
        with patch.object(AgentRunner, 'execute') as execute:
            execute.return_value = self.message
            self._retry()

        self.assertEqual(
            Message.objects.filter(
                conversation=self.convo, sender_user=self.user,
            ).count(),
            1,
        )
        # Resumed from the saved row rather than appending a new one.
        self.assertEqual(
            execute.call_args.kwargs['existing_message'], self.message,
        )

    def test_should_rewrite_the_text_when_content_is_given(self) -> None:
        with patch.object(AgentRunner, 'execute') as execute:
            execute.return_value = self.message
            self._retry(content='the edited ask')

        self.message.refresh_from_db()
        self.assertEqual(
            self.message.content_blocks,
            [{'type': 'text', 'text': 'the edited ask'}],
        )
        self.assertIsNotNone(self.message.edited_at)

    def test_should_refuse_a_message_that_is_not_the_last(self) -> None:
        Message.objects.create(
            conversation=self.convo,
            role=MessageRole.USER,
            content_blocks=[{'type': 'text', 'text': 'newer turn'}],
            sender_user=self.user,
        )
        with self.assertRaises(RunNotResumable):
            self._retry()

    def test_should_refuse_someone_elses_message(self) -> None:
        """A fellow participant still can't retry a turn they didn't
        write — access to the conversation isn't access to the message."""
        other = CustomUser.objects.create_user(
            email='intruder@example.com', password='hunter22', first_name='I',
        )
        ConversationParticipant.objects.create(
            conversation=self.convo, user=other,
        )
        with self.assertRaises(MessageNotFound):
            self.service.retry_message(
                user=other,
                conversation_id=str(self.convo.id),
                message_id=str(self.message.id),
            )

    def test_should_refuse_while_a_turn_is_still_running(self) -> None:
        AgentRun.objects.filter(pk=self.run.pk).update(
            status=AgentRunStatus.RUNNING, updated_at=timezone.now(),
        )
        with self.assertRaises(RunNotResumable):
            self._retry()

    def test_should_ignore_agent_rows_after_the_message(self) -> None:
        """A turn that died mid tool-loop leaves rows the user never
        sees — they must not make the message look "not last"."""
        Message.objects.create(
            conversation=self.convo,
            role=MessageRole.ASSISTANT,
            content_blocks=[{'type': 'tool_use', 'id': 't1', 'name': 'x'}],
            produced_by_run=self.run,
        )
        with patch.object(AgentRunner, 'execute') as execute:
            execute.return_value = self.message
            self._retry()  # should not raise
