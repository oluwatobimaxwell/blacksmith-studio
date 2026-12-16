"""Behaviour for human↔human direct messages.

A DM between two people is a `one_to_one` conversation with two user
participants and no agent — so creating it, posting to it, and the
teammate unread state all skip the agent/LLM path.
"""

from __future__ import annotations

from datetime import timedelta

from django.utils import timezone
from rest_framework.test import APITestCase

from apps.ai.models import ConversationKind, Message, MessageRole
from apps.projects.models import (
    Archetype,
    Project,
    ProjectMembership,
    SetupPath,
    Specialization,
)
from apps.users.models import CustomUser


def _user(email: str, first: str = 'U') -> CustomUser:
    return CustomUser.objects.create_user(
        email=email, password='x', first_name=first,
    )


def _project(user: CustomUser) -> Project:
    return Project.objects.create(
        user=user, name='Atlas',
        archetype=Archetype.STARTUP_SENIOR,
        specialization=Specialization.FULLSTACK,
        setup_path=SetupPath.NEW,
    )


class HumanDmTests(APITestCase):
    def setUp(self) -> None:
        self.owner = _user('owner@example.com', 'Ada')
        self.project = _project(self.owner)
        self.member = _user('member@example.com', 'Bee')
        ProjectMembership.objects.create(
            project=self.project, user=self.member,
            specialization=Specialization.BACKEND,
        )
        self.stranger = _user('stranger@example.com', 'Cid')
        self.client.force_authenticate(user=self.owner)

    def _create_dm(self, target, project=None):
        return self.client.post('/api/ai/conversations/', {
            'kind': ConversationKind.ONE_TO_ONE,
            'agent_slugs': [],
            'extra_user_ids': [target.id],
            'project_id': str((project or self.project).id),
        }, format='json')

    # ── create ──────────────────────────────────────────────────────

    def test_should_create_a_dm_between_two_members(self) -> None:
        res = self._create_dm(self.member)
        self.assertEqual(res.status_code, 201, res.data)
        users = {
            p['user'] for p in res.data['participants'] if p['user'] is not None
        }
        self.assertEqual(users, {self.owner.id, self.member.id})
        agents = [p for p in res.data['participants'] if p['agent_slug']]
        self.assertEqual(agents, [])

    def test_should_reject_a_dm_to_a_non_member(self) -> None:
        res = self._create_dm(self.stranger)
        self.assertEqual(res.status_code, 400)

    def test_should_reject_a_one_to_one_with_no_counterpart(self) -> None:
        res = self.client.post('/api/ai/conversations/', {
            'kind': ConversationKind.ONE_TO_ONE,
            'agent_slugs': [],
            'extra_user_ids': [],
            'project_id': str(self.project.id),
        }, format='json')
        self.assertEqual(res.status_code, 400)

    # ── send ────────────────────────────────────────────────────────

    def test_should_persist_a_human_message_with_no_agent_reply(self) -> None:
        convo_id = self._create_dm(self.member).data['id']
        res = self.client.post(
            f'/api/ai/conversations/{convo_id}/messages/',
            {'content': 'hey, got a sec?'}, format='json',
        )
        self.assertEqual(res.status_code, 201, res.data)
        from apps.ai.models import Conversation
        convo = Conversation.objects.get(id=convo_id)
        messages = list(convo.messages.all())
        self.assertEqual(len(messages), 1)
        self.assertEqual(messages[0].role, MessageRole.USER)
        self.assertEqual(messages[0].sender_user_id, self.owner.id)
        self.assertIsNone(messages[0].produced_by_run_id)

    def test_should_reject_an_empty_human_message(self) -> None:
        convo_id = self._create_dm(self.member).data['id']
        res = self.client.post(
            f'/api/ai/conversations/{convo_id}/messages/',
            {'content': '   '}, format='json',
        )
        self.assertEqual(res.status_code, 400)

    # ── teammate unread / preview ───────────────────────────────────

    def test_should_flag_unread_and_preview_for_the_recipient(self) -> None:
        convo_id = self._create_dm(self.member).data['id']
        self.client.post(
            f'/api/ai/conversations/{convo_id}/messages/',
            {'content': 'ping'}, format='json',
        )
        # The recipient sees the sender's row as unread with a preview.
        self.client.force_authenticate(user=self.member)
        res = self.client.get(f'/api/ai/teammates/?project_id={self.project.id}')
        owner_row = next(
            r for r in res.data if r['id'] == f'human:{self.owner.id}'
        )
        self.assertTrue(owner_row['has_unread'])
        self.assertIsNotNone(owner_row['latest_message'])

    def test_should_not_flag_unread_for_the_sender(self) -> None:
        convo_id = self._create_dm(self.member).data['id']
        self.client.post(
            f'/api/ai/conversations/{convo_id}/messages/',
            {'content': 'ping'}, format='json',
        )
        # The sender read up to their own message — preview yes, unread no.
        res = self.client.get(f'/api/ai/teammates/?project_id={self.project.id}')
        member_row = next(
            r for r in res.data if r['id'] == f'human:{self.member.id}'
        )
        self.assertFalse(member_row['has_unread'])
        self.assertIsNotNone(member_row['latest_message'])

    # ── edit ────────────────────────────────────────────────────────

    def _send(self, convo_id: str, content: str = 'ping') -> str:
        return self.client.post(
            f'/api/ai/conversations/{convo_id}/messages/',
            {'content': content}, format='json',
        ).data['id']

    def _detail_url(self, convo_id: str, message_id: str) -> str:
        return f'/api/ai/conversations/{convo_id}/messages/{message_id}/'

    @staticmethod
    def _age_message(message_id: str, minutes: int) -> None:
        """Backdate a message's created_at so the edit-window guard sees
        it as older than `minutes`."""
        Message.objects.filter(pk=message_id).update(
            created_at=timezone.now() - timedelta(minutes=minutes),
        )

    def test_should_edit_own_message_and_stamp_edited_at(self) -> None:
        convo_id = self._create_dm(self.member).data['id']
        msg_id = self._send(convo_id, 'helo')
        res = self.client.patch(
            self._detail_url(convo_id, msg_id),
            {'content': 'hello there'}, format='json',
        )
        self.assertEqual(res.status_code, 200, res.data)
        self.assertEqual(
            res.data['content_blocks'], [{'type': 'text', 'text': 'hello there'}],
        )
        self.assertIsNotNone(res.data['edited_at'])
        self.assertFalse(res.data['is_deleted'])

    def test_should_reject_an_empty_edit(self) -> None:
        convo_id = self._create_dm(self.member).data['id']
        msg_id = self._send(convo_id)
        res = self.client.patch(
            self._detail_url(convo_id, msg_id),
            {'content': '   '}, format='json',
        )
        self.assertEqual(res.status_code, 400)

    def test_should_forbid_editing_someone_elses_message(self) -> None:
        convo_id = self._create_dm(self.member).data['id']
        msg_id = self._send(convo_id)
        # The recipient tries to edit the owner's message.
        self.client.force_authenticate(user=self.member)
        res = self.client.patch(
            self._detail_url(convo_id, msg_id),
            {'content': 'not mine'}, format='json',
        )
        self.assertEqual(res.status_code, 403)

    def test_should_not_edit_last_message_at_on_edit(self) -> None:
        from apps.ai.models import Conversation
        convo_id = self._create_dm(self.member).data['id']
        msg_id = self._send(convo_id)
        before = Conversation.objects.get(id=convo_id).last_message_at
        self.client.patch(
            self._detail_url(convo_id, msg_id),
            {'content': 'fixed a typo'}, format='json',
        )
        after = Conversation.objects.get(id=convo_id).last_message_at
        self.assertEqual(before, after)

    # ── unsend ──────────────────────────────────────────────────────

    def test_should_unsend_own_message_into_a_tombstone(self) -> None:
        convo_id = self._create_dm(self.member).data['id']
        msg_id = self._send(convo_id, 'oops secret')
        res = self.client.delete(self._detail_url(convo_id, msg_id))
        self.assertEqual(res.status_code, 200, res.data)
        self.assertTrue(res.data['is_deleted'])
        # Content is blanked so it never reaches the client again.
        self.assertEqual(res.data['content_blocks'], [])

    def test_should_hide_unsent_content_from_the_recipient(self) -> None:
        convo_id = self._create_dm(self.member).data['id']
        msg_id = self._send(convo_id, 'oops secret')
        self.client.delete(self._detail_url(convo_id, msg_id))
        # The recipient lists messages — the row is a tombstone.
        self.client.force_authenticate(user=self.member)
        res = self.client.get(
            f'/api/ai/conversations/{convo_id}/messages/',
        )
        row = next(m for m in res.data['results'] if m['id'] == msg_id)
        self.assertTrue(row['is_deleted'])
        self.assertEqual(row['content_blocks'], [])

    def test_should_forbid_unsending_someone_elses_message(self) -> None:
        convo_id = self._create_dm(self.member).data['id']
        msg_id = self._send(convo_id)
        self.client.force_authenticate(user=self.member)
        res = self.client.delete(self._detail_url(convo_id, msg_id))
        self.assertEqual(res.status_code, 403)

    def test_should_404_when_editing_an_already_unsent_message(self) -> None:
        convo_id = self._create_dm(self.member).data['id']
        msg_id = self._send(convo_id)
        self.client.delete(self._detail_url(convo_id, msg_id))
        res = self.client.patch(
            self._detail_url(convo_id, msg_id),
            {'content': 'too late'}, format='json',
        )
        self.assertEqual(res.status_code, 404)

    # ── edit window ─────────────────────────────────────────────────

    def test_should_reject_editing_after_the_edit_window(self) -> None:
        convo_id = self._create_dm(self.member).data['id']
        msg_id = self._send(convo_id, 'typo')
        self._age_message(msg_id, minutes=11)
        res = self.client.patch(
            self._detail_url(convo_id, msg_id),
            {'content': 'fixed'}, format='json',
        )
        self.assertEqual(res.status_code, 400)

    def test_should_reject_unsending_after_the_edit_window(self) -> None:
        convo_id = self._create_dm(self.member).data['id']
        msg_id = self._send(convo_id, 'old news')
        self._age_message(msg_id, minutes=11)
        res = self.client.delete(self._detail_url(convo_id, msg_id))
        self.assertEqual(res.status_code, 400)

    def test_should_allow_editing_within_the_edit_window(self) -> None:
        convo_id = self._create_dm(self.member).data['id']
        msg_id = self._send(convo_id, 'typo')
        self._age_message(msg_id, minutes=9)
        res = self.client.patch(
            self._detail_url(convo_id, msg_id),
            {'content': 'fixed'}, format='json',
        )
        self.assertEqual(res.status_code, 200, res.data)
