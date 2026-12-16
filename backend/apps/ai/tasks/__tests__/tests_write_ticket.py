"""`run_ticket_writing` — the half that reports back."""

from __future__ import annotations

from unittest.mock import patch

from django.test import TestCase

from apps.ai.models import Conversation, ConversationKind, Message
from apps.ai.services.ticket_planning.planning_refused import PlanningRefused
from apps.ai.services.ticket_writing import TicketThread
from apps.ai.tasks.write_ticket import run_ticket_writing
from apps.sprints.__tests__.factories import make_project, make_sprint, make_task, make_user

ASK = 'let merchants export their listings as a spreadsheet'
WRITE = 'apps.ai.services.ticket_planning.ticket_writer.TicketWriter.write'


class RunTicketWritingTests(TestCase):
    def setUp(self) -> None:
        self.user = make_user('owner@example.com')
        self.project = make_project(self.user)
        self.sprint = make_sprint(self.project)
        self.conversation = Conversation.objects.create(
            project=self.project, kind=ConversationKind.ONE_TO_ONE,
        )

    def _run(self, **patch_kwargs):
        with patch(WRITE, **patch_kwargs) as write:
            landed = run_ticket_writing(
                conversation_id=str(self.conversation.id),
                project_id=str(self.project.id),
                sprint_id=str(self.sprint.id),
                ask=ASK,
                user_id=self.user.pk,
            )
        return landed, write

    @property
    def _text(self) -> str:
        return Message.objects.get(conversation=self.conversation).content_blocks[0]['text']

    def test_should_end_the_message_it_opened_with_the_ticket(self) -> None:
        """One message throughout, ending as where the ticket went."""
        task = make_task(self.sprint, title='Export listings')
        task.code = 'PC-007'
        task.save(update_fields=['code'])

        landed, write = self._run(return_value=task)

        self.assertTrue(landed)
        self.assertEqual(Message.objects.count(), 1)
        self.assertIn('PC-007 · Export listings', self._text)
        self.assertEqual(write.call_args.kwargs['ask'], ASK)

    def test_should_show_the_phase_as_the_writer_says_it(self) -> None:
        """`writing` is deliberately not shown: it arrives with the
        answer, and a line for it would be overwritten a moment later."""
        def _say(**kwargs):
            kwargs['on_phase']('reading')
            kwargs['on_phase']('writing')
            raise PlanningRefused('busy')

        with patch(WRITE, side_effect=_say):
            with patch.object(TicketThread, '_rewrite', autospec=True) as rewrite:
                run_ticket_writing(
                    conversation_id=str(self.conversation.id),
                    project_id=str(self.project.id),
                    sprint_id=str(self.sprint.id),
                    ask=ASK,
                )

        shown = [c.args[1] for c in rewrite.call_args_list]
        self.assertTrue(any('reading the codebase' in s for s in shown))
        self.assertFalse(any('writing' in s for s in shown[:-1]))

    def test_should_say_so_when_the_run_was_refused(self) -> None:
        landed, _ = self._run(side_effect=PlanningRefused('checkout busy'))

        self.assertFalse(landed)
        self.assertEqual(self._text, TicketThread.unavailable)

    def test_should_still_reply_when_the_service_raises(self) -> None:
        """Otherwise the message reads "writing that ticket" forever."""
        landed, _ = self._run(side_effect=RuntimeError('boom'))

        self.assertFalse(landed)
        self.assertEqual(self._text, TicketThread.unavailable)

    def test_should_do_nothing_for_a_sprint_off_this_project(self) -> None:
        other = make_sprint(make_project(make_user('other@example.com')))
        with patch(WRITE) as write:
            landed = run_ticket_writing(
                conversation_id=str(self.conversation.id),
                project_id=str(self.project.id),
                sprint_id=str(other.id), ask=ASK,
            )

        self.assertFalse(landed)
        write.assert_not_called()
        self.assertEqual(Message.objects.count(), 0)
