"""Chats in search: found by title or by what was said in them, and only the caller's own."""

from __future__ import annotations

from django.test import TestCase

from apps.ai.agent_slugs import AgentSlug
from apps.ai.models import Conversation, ConversationKind, ConversationParticipant, Message, MessageRole
from apps.search.services import ProjectSearchService
from apps.sprints.models import ProjectSession
from apps.sprints.utils.enums import ProjectSessionKind

from apps.search.__tests__._seed import make_user, seed_project


class ChatSearchTests(TestCase):
    def setUp(self) -> None:
        self.user, self.project, _ = seed_project()
        self.service = ProjectSearchService()

    def search(self, query: str, user=None):
        return self.service.search(user=user or self.user, project=self.project, query=query).hits

    def code_chat(self, title: str = '', user=None) -> ProjectSession:
        conversation = Conversation.objects.create(project=self.project, kind=ConversationKind.PROJECT_SESSION)
        return ProjectSession.objects.create(
            project=self.project, user=user or self.user, kind=ProjectSessionKind.AGENT,
            agent_slug=AgentSlug.RAVI, conversation=conversation, title=title,
        )

    def plain_chat(self, title: str = '') -> Conversation:
        chat = Conversation.objects.create(project=self.project, kind=ConversationKind.PROJECT_CHAT, title=title)
        ConversationParticipant.objects.create(conversation=chat, user=self.user)
        return chat

    @staticmethod
    def say(conversation: Conversation, text: str) -> None:
        Message.objects.create(
            conversation=conversation, role=MessageRole.USER, content_blocks=[{'type': 'text', 'text': text}],
        )

    def test_should_find_a_code_chat_by_its_title(self) -> None:
        chat = self.code_chat('Speed up the invoice list')

        hits = [hit for hit in self.search('invoice') if hit.kind == 'session']

        self.assertEqual([hit.id for hit in hits], [str(chat.pk)])
        self.assertEqual(hits[0].snippet, '')

    def test_should_find_a_code_chat_by_what_was_said_and_show_the_line(self) -> None:
        chat = self.code_chat('Payments')
        self.say(chat.conversation, 'Check the Stripe signature first')
        self.say(chat.conversation, 'Unrelated')

        hits = [hit for hit in self.search('signature') if hit.kind == 'session']

        self.assertEqual([hit.id for hit in hits], [str(chat.pk)])
        self.assertEqual(hits[0].snippet, 'Check the Stripe signature first')

    def test_should_rank_a_title_match_above_a_message_match(self) -> None:
        said = self.code_chat('Payments')
        self.say(said.conversation, 'the invoice total is off')
        titled = self.code_chat('Invoice reminders')

        hits = [hit.id for hit in self.search('invoice') if hit.kind == 'session']

        self.assertEqual(hits, [str(titled.pk), str(said.pk)])

    def test_should_find_a_plain_chat_by_what_was_said(self) -> None:
        chat = self.plain_chat('Questions')
        self.say(chat, 'How do refunds reach the ledger?')

        hits = [hit for hit in self.search('refunds') if hit.kind == 'chat']

        self.assertEqual([hit.id for hit in hits], [str(chat.pk)])

    def test_should_leave_out_somebody_elses_and_deleted_and_hidden_chats(self) -> None:
        other = make_user('other@example.com')
        self.code_chat('Invoice export', user=other)
        deleted = self.code_chat('Invoice cleanup')
        deleted.deleted_at = deleted.created_at
        deleted.save(update_fields=['deleted_at'])
        hidden = self.code_chat('Invoice wording')
        hidden.hidden = True
        hidden.save(update_fields=['hidden'])

        self.assertEqual([hit for hit in self.search('invoice') if hit.kind == 'session'], [])

    def test_should_group_chats_in_their_own_family(self) -> None:
        self.code_chat('Invoice reminders')

        result = self.service.search(user=self.user, project=self.project, query='invoice', families=['chats'])

        self.assertEqual({hit.kind for hit in result.hits}, {'session'})
