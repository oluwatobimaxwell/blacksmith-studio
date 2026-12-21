"""A plain chat the studio showed as a draft, made on its first message with the id the draft had: a retry finds the
same chat, and someone else's id is refused."""

from __future__ import annotations

import uuid

from rest_framework.test import APITestCase

from apps.ai.__tests__.tests_human_dm import _project, _user
from apps.ai.models import Conversation, ConversationKind


class DraftedConversationTests(APITestCase):
    def setUp(self) -> None:
        self.owner = _user('owner@example.com', 'Ada')
        self.project = _project(self.owner)
        self.client.force_authenticate(user=self.owner)

    def test_should_make_the_chat_with_the_id_its_draft_had_and_find_it_again(self) -> None:
        draft = str(uuid.uuid4())

        made = self._start(draft)
        again = self._start(draft)

        self.assertEqual((made.status_code, again.status_code), (201, 201), again.content)
        self.assertEqual((made.json()['id'], again.json()['id']), (draft, draft))
        self.assertEqual(Conversation.objects.filter(pk=draft).count(), 1)

    def test_should_refuse_a_draft_id_that_is_someone_elses_chat(self) -> None:
        draft = str(uuid.uuid4())
        self._start(draft)
        self.client.force_authenticate(user=_user('other@example.com', 'Bee'))

        refused = self._start(draft)

        self.assertEqual(refused.status_code, 404, refused.content)

    def _start(self, draft: str):
        body = {
            'kind': ConversationKind.PROJECT_CHAT,
            'agent_slugs': ['agent'],
            'project_id': str(self.project.pk),
            'id': draft,
        }
        return self.client.post('/api/ai/conversations/', body, format='json')
