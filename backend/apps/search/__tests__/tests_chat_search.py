"""Chats in search: found by title or by what was said in them, and only the caller's own that the studio opens."""

from __future__ import annotations

import json
from unittest import mock

from django.test import TestCase

from apps.ai.agent_slugs import AgentSlug
from apps.ai.models import Conversation, ConversationKind, ConversationParticipant, Message, MessageRole
from apps.search.services import ProjectSearchService
from apps.sprints.models import ProjectSession, TaskMessage, TaskRun, TaskRunTrail
from apps.sprints.services.chats.project_session_service import ProjectSessionService
from apps.sprints.services.runs.task_run_service import TaskRunService
from apps.sprints.utils.enums import ProjectSessionKind

from apps.search.__tests__._seed import make_user, seed_project


@mock.patch.object(TaskRunService, 'queue')
@mock.patch.object(ProjectSessionService, '_require_sendable')
class ChatSearchTests(TestCase):
    def setUp(self) -> None:
        self.user, self.project, _ = seed_project()
        self.service = ProjectSearchService()

    def search(self, query: str):
        return self.service.search(user=self.user, project=self.project, query=query).hits

    def hits(self, query: str, kind: str = 'session'):
        return [hit for hit in self.search(query) if hit.kind == kind]

    def code_chat(self, title: str = '', user=None, kind: str = ProjectSessionKind.AGENT) -> ProjectSession:
        return ProjectSession.objects.create(
            project=self.project, user=user or self.user, kind=kind, agent_slug=AgentSlug.RAVI, title=title,
        )

    def send(self, session: ProjectSession, text: str) -> None:
        ProjectSessionService().send(session, author=self.user, body=text)

    @staticmethod
    def reply(session: ProjectSession, text: str) -> None:
        if session.conversation is None:
            session.conversation = Conversation.objects.create(
                project=session.project, kind=ConversationKind.PROJECT_SESSION,
            )
            session.save(update_fields=['conversation'])
        Message.objects.create(
            conversation=session.conversation, role=MessageRole.ASSISTANT,
            content_blocks=[{'type': 'text', 'text': text}],
        )

    def finished_turn(self, session: ProjectSession, steps: list[tuple[str, object]], closing: str) -> None:
        run = TaskRun.objects.create(session=session, agent_slug=AgentSlug.RAVI)
        TaskRunTrail.objects.create(run=run, steps=[
            {'seq': seq, 'kind': kind, 'line': line if isinstance(line, str) else json.dumps(line), 'at': None}
            for seq, (kind, line) in enumerate(steps, start=1)
        ])
        self.reply(session, closing)

    def plain_chat(self, title: str = '') -> Conversation:
        chat = Conversation.objects.create(project=self.project, kind=ConversationKind.PROJECT_CHAT, title=title)
        ConversationParticipant.objects.create(conversation=chat, user=self.user)
        return chat

    def test_should_find_a_code_chat_by_its_title(self, *_) -> None:
        chat = self.code_chat('Speed up the invoice list')

        hits = self.hits('invoice')

        self.assertEqual([hit.id for hit in hits], [str(chat.pk)])
        self.assertEqual(hits[0].snippet, '')

    def test_should_find_a_chat_by_a_later_message_sent_before_any_turn_ran(self, *_) -> None:
        chat = self.code_chat()
        self.send(chat, 'Speed up the invoice list')
        self.send(chat, 'Check the Stripe signature first')
        chat.refresh_from_db()

        hits = self.hits('signature')

        self.assertIsNone(chat.conversation_id)
        self.assertEqual([hit.id for hit in hits], [str(chat.pk)])
        self.assertEqual(hits[0].title, 'Speed up the invoice list')
        self.assertEqual(hits[0].snippet, 'Check the Stripe signature first')

    def test_should_find_a_chat_by_what_the_teammate_answered(self, *_) -> None:
        chat = self.code_chat('Payments')
        self.send(chat, 'Fix the webhook')
        self.reply(chat, 'I will verify the signature before reading the event')

        hits = self.hits('signature')

        self.assertEqual([hit.id for hit in hits], [str(chat.pk)])
        self.assertEqual(hits[0].snippet, 'I will verify the signature before reading the event')

    def test_should_find_a_chat_by_an_earlier_reply_of_a_finished_turn(self, *_) -> None:
        chat = self.code_chat('Payments')
        self.finished_turn(chat, [
            ('said', 'Looking at the webhook first.\nThe idempotency key is missing on retries.'),
            ('step', 'Read idempotency_notes.py'),
            ('said', 'Fixed it.'),
        ], closing='All done: the webhook is fixed.')

        hits = self.hits('idempotency')

        self.assertEqual([hit.id for hit in hits], [str(chat.pk)])
        self.assertEqual(hits[0].snippet, 'The idempotency key is missing on retries.')

    def test_should_find_a_turn_by_its_plan_question_and_answer_but_not_their_keys(self, *_) -> None:
        chat = self.code_chat('Payments')
        self.finished_turn(chat, [
            ('plan', {'plan': '1. Move refunds to a queue'}),
            ('ask', {'questions': [{
                'question': 'Which currency first?', 'header': 'Currency',
                'options': [{'label': 'Euro', 'description': 'Most invoices are in euros'}],
            }]}),
            ('answer', {
                'question': 'toolu_1', 'answers': {'Which currency first?': 'Euro'},
                'annotations': {'Which currency first?': {'notes': 'then the krona'}},
            }),
        ], closing='Done.')

        self.assertEqual([hit.snippet for hit in self.hits('queue')], ['1. Move refunds to a queue'])
        self.assertEqual([hit.snippet for hit in self.hits('invoices')], ['- Euro: Most invoices are in euros'])
        self.assertEqual([hit.snippet for hit in self.hits('krona')], ['Which currency first? Euro (then the krona)'])
        self.assertEqual(self.hits('header'), [])
        self.assertEqual(self.hits('toolu'), [])

    def test_should_find_a_question_kept_in_the_older_single_question_shape(self, *_) -> None:
        chat = self.code_chat('Payments')
        self.finished_turn(chat, [
            ('ask', {'question': 'Should refunds be partial?', 'options': [{'label': 'Yes', 'detail': 'Per line item'}]}),
            ('answer', {'question': 'toolu_2', 'note': 'split them by tax rate'}),
        ], closing='Done.')

        self.assertEqual([hit.snippet for hit in self.hits('partial')], ['Should refunds be partial?'])
        self.assertEqual([hit.snippet for hit in self.hits('item')], ['- Yes: Per line item'])
        self.assertEqual([hit.snippet for hit in self.hits('rate')], ['split them by tax rate'])

    def test_should_leave_out_what_the_chat_does_not_show(self, *_) -> None:
        chat = self.code_chat('Payments')
        self.finished_turn(chat, [
            ('said', 'Base directory for this skill: /skills/create-pr\nAlways rebase first.'),
            ('said', '[Request interrupted by user]'),
            ('step', 'Ran rebase_tool'),
        ], closing='Done.')

        self.assertEqual(self.hits('rebase'), [])
        self.assertEqual(self.hits('interrupted'), [])

    def test_should_show_the_latest_line_said_of_either_side(self, *_) -> None:
        chat = self.code_chat('Payments')
        self.reply(chat, 'The signature check is in')
        self.send(chat, 'Now log every bad signature')

        self.assertEqual(self.hits('signature')[0].snippet, 'Now log every bad signature')

    def test_should_rank_a_title_match_above_a_message_match(self, *_) -> None:
        said = self.code_chat('Payments')
        self.send(said, 'the invoice total is off')
        titled = self.code_chat('Invoice reminders')

        self.assertEqual([hit.id for hit in self.hits('invoice')], [str(titled.pk), str(said.pk)])

    def test_should_still_find_an_older_chat_beside_a_very_active_one(self, *_) -> None:
        older = self.code_chat('Reports')
        self.send(older, 'the ledger export is slow')
        busy = self.code_chat('Ledger cleanup')
        TaskMessage.objects.bulk_create([
            TaskMessage(session=busy, author=self.user, body=f'ledger row {n}') for n in range(400)
        ])

        found = {hit.id for hit in self.hits('ledger')}

        self.assertEqual(found, {str(older.pk), str(busy.pk)})

    def test_should_find_a_plain_chat_by_what_was_said(self, *_) -> None:
        chat = self.plain_chat('Questions')
        Message.objects.create(
            conversation=chat, role=MessageRole.USER,
            content_blocks=[{'type': 'text', 'text': 'How do refunds reach the ledger?'}],
        )

        hits = self.hits('refunds', kind='chat')

        self.assertEqual([hit.id for hit in hits], [str(chat.pk)])
        self.assertEqual(hits[0].snippet, 'How do refunds reach the ledger?')

    def test_should_leave_out_chats_the_studio_does_not_open_for_the_caller(self, *_) -> None:
        self.code_chat('Invoice export', user=make_user('other@example.com'))
        self.code_chat('Invoice docs', kind=ProjectSessionKind.DOCS)
        deleted = self.code_chat('Invoice cleanup')
        deleted.deleted_at = deleted.created_at
        deleted.save(update_fields=['deleted_at'])
        hidden = self.code_chat('Invoice wording')
        hidden.hidden = True
        hidden.save(update_fields=['hidden'])

        self.assertEqual(self.hits('invoice'), [])

    def test_should_group_chats_in_their_own_family(self, *_) -> None:
        self.code_chat('Invoice reminders')

        result = self.service.search(user=self.user, project=self.project, query='invoice', families=['chats'])

        self.assertEqual({hit.kind for hit in result.hits}, {'session'})
