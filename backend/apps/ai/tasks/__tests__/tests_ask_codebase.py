"""`run_codebase_question` — the half that reports back."""

from __future__ import annotations

from unittest.mock import patch

from django.test import TestCase

from apps.ai.models import (
    Conversation,
    ConversationKind,
    Message,
    MessageRole,
)
from apps.ai.services.codebase_question import CodebaseQuestionThread
from apps.ai.tasks.ask_codebase import run_codebase_question
from apps.projects.models import (
    Archetype,
    Project,
    SetupPath,
    Specialization,
)
from apps.users.models import CustomUser

QUESTION = 'how does the booking flow reach the payment step?'
WATCH = 'services.developer.developer.ProjectSandboxDev.watch_find'


def _done(text: str | None) -> dict:
    return {'kind': 'done', 'ok': text is not None, 'text': text}


class RunCodebaseQuestionTests(TestCase):
    def setUp(self) -> None:
        self.user = CustomUser.objects.create_user(
            email='owner@example.com', password='x', first_name='O',
        )
        self.project = Project.objects.create(
            user=self.user, name='Atlas',
            archetype=Archetype.STARTUP_SENIOR,
            specialization=Specialization.FULLSTACK,
            setup_path=SetupPath.NEW,
            repo_full_name='owner/repo',
            github_installation_id=1,
        )
        self.conversation = Conversation.objects.create(
            project=self.project, kind=ConversationKind.ONE_TO_ONE,
        )

    def _run(self, events=None, raises=False, **overrides):
        kwargs = (
            {'side_effect': RuntimeError('boom')} if raises
            else {'return_value': iter(events or [])}
        )
        with patch(WATCH, **kwargs):
            return run_codebase_question(**{
                'conversation_id': str(self.conversation.id),
                'project_id': str(self.project.id),
                'question': QUESTION,
                'user_id': self.user.pk,
                **overrides,
            })

    @property
    def _text(self) -> str:
        return Message.objects.get(
            conversation=self.conversation,
        ).content_blocks[0]['text']

    def test_should_answer_in_the_message_it_opened_with(self) -> None:
        """One message throughout, so the thread does not show two
        turns for one question."""
        found = self._run([_done('It goes through `checkout.py:40`.')])

        self.assertTrue(found)
        self.assertEqual(Message.objects.count(), 1)
        self.assertEqual(self._text, 'It goes through `checkout.py:40`.')
        self.assertEqual(
            Message.objects.get().role, MessageRole.ASSISTANT,
        )

    def test_should_leave_the_opening_line_when_nothing_came_back(
        self,
    ) -> None:
        """A stream that ends without a `done` is still an answer
        owed."""
        found = self._run([{'kind': 'tool', 'name': 'Read', 'summary': ''}])

        self.assertFalse(found)
        self.assertEqual(self._text, CodebaseQuestionThread.unavailable)

    def test_should_say_so_when_the_agent_found_nothing(self) -> None:
        found = self._run([_done(None)])

        self.assertFalse(found)
        self.assertEqual(self._text, CodebaseQuestionThread.unavailable)

    def test_should_still_reply_when_the_developer_raises(self) -> None:
        """Otherwise the message reads 'reading the codebase' forever."""
        found = self._run(raises=True)

        self.assertFalse(found)
        self.assertEqual(self._text, CodebaseQuestionThread.unavailable)

    def test_should_show_progress_before_the_answer_lands(self) -> None:
        seen = []

        def _capture(*args, **kwargs):
            seen.append(self._text)
            return iter([_done('Done.')])

        with patch(WATCH, side_effect=_capture):
            run_codebase_question(
                conversation_id=str(self.conversation.id),
                project_id=str(self.project.id),
                question=QUESTION,
            )

        # The message was already in the thread when the read began.
        self.assertEqual(seen, [CodebaseQuestionThread.opening])
        self.assertEqual(self._text, 'Done.')

    def test_should_do_nothing_when_the_conversation_is_gone(self) -> None:
        """Cleared or deleted between asking and answering."""
        conversation_id = str(self.conversation.id)
        self.conversation.delete()

        found = self._run([_done('Yes.')], conversation_id=conversation_id)

        self.assertFalse(found)
        self.assertEqual(Message.objects.count(), 0)

    def test_should_work_for_nobody_in_particular(self) -> None:
        """`user_id` is optional — the credential falls back to the
        App install."""
        self.assertTrue(self._run([_done('Yes.')], user_id=None))

    def test_should_not_choke_on_a_turn_that_had_no_run(self) -> None:
        """`run_id` is empty then, and an empty string is not a UUID
        Django will look up."""
        self.assertTrue(self._run([_done('Yes.')], run_id=''))
