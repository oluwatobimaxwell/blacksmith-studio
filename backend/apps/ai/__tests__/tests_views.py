"""HTTP-level tests focused on pagination of the list endpoints.

Uses DRF's `APIClient` so the request goes through the real router,
serializers, pagination class, and auth — not just the service layer.
"""

from __future__ import annotations

from unittest.mock import patch

from rest_framework.test import APIClient, APITestCase

from apps.projects.models import Project
from apps.users.models import CustomUser

from apps.ai.models import (
    AgentRun,
    Conversation,
    ConversationKind,
    ConversationParticipant,
    ConversationStatus,
    Message,
    MessageRole,
    ParticipantRole,
)


def _seed_user_and_project() -> tuple[CustomUser, Project]:
    user = CustomUser.objects.create_user(
        email='apprentice@example.com',
        password='hunter22',
        first_name='Apprentice',
    )
    project = Project.objects.create(
        user=user,
        name='Lendkit',
        archetype='startup-senior',
        specialization='fullstack',
        setup_path='new',
    )
    return user, project


def _seed_conversation_with_messages(
    user: CustomUser, project: Project, message_count: int,
) -> Conversation:
    convo = Conversation.objects.create(
        kind=ConversationKind.ONE_TO_ONE, project=project,
    )
    ConversationParticipant.objects.create(
        conversation=convo, user=user, role_in_convo=ParticipantRole.OWNER,
    )
    ConversationParticipant.objects.create(conversation=convo, agent_slug='adaeze')
    AgentRun.objects.create(conversation=convo, agent_slug='adaeze')
    for i in range(message_count):
        Message.objects.create(
            conversation=convo,
            role=MessageRole.USER if i % 2 == 0 else MessageRole.ASSISTANT,
            content_blocks=[{'type': 'text', 'text': f'msg {i}'}],
            sender_user=user if i % 2 == 0 else None,
        )
    return convo


class ConversationListPaginationTests(APITestCase):
    def setUp(self) -> None:
        self.user, self.project = _seed_user_and_project()
        self.client: APIClient
        self.client.force_authenticate(user=self.user)

    def test_should_paginate_conversation_list(self) -> None:
        for _ in range(25):
            _seed_conversation_with_messages(self.user, self.project, message_count=0)
        response = self.client.get('/api/ai/conversations/')
        self.assertEqual(response.status_code, 200)
        # PageNumberPagination envelope: count + next + previous + results
        self.assertIn('count', response.data)
        self.assertIn('results', response.data)
        self.assertEqual(response.data['count'], 25)
        self.assertEqual(len(response.data['results']), 20)
        self.assertIsNotNone(response.data['next'])
        self.assertIsNone(response.data['previous'])

    def test_should_serve_second_page(self) -> None:
        for _ in range(25):
            _seed_conversation_with_messages(self.user, self.project, message_count=0)
        response = self.client.get('/api/ai/conversations/?page=2')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data['results']), 5)
        self.assertIsNone(response.data['next'])
        self.assertIsNotNone(response.data['previous'])

    def test_should_filter_by_status(self) -> None:
        # 3 open + 2 closed channels for the same user/project.
        for _ in range(3):
            _seed_conversation_with_messages(self.user, self.project, message_count=0)
        for _ in range(2):
            convo = _seed_conversation_with_messages(
                self.user, self.project, message_count=0,
            )
            convo.status = ConversationStatus.CLOSED
            convo.save(update_fields=['status'])

        open_resp = self.client.get('/api/ai/conversations/?status=open')
        closed_resp = self.client.get('/api/ai/conversations/?status=closed')
        self.assertEqual(open_resp.data['count'], 3)
        self.assertEqual(closed_resp.data['count'], 2)

    def test_should_400_on_unknown_status_value(self) -> None:
        # `django-filter`'s `ChoiceFilter` validates input — unknown
        # values fail loudly with 400 rather than silently returning
        # every row, which is the right contract for typed enums.
        for _ in range(2):
            _seed_conversation_with_messages(self.user, self.project, message_count=0)
        response = self.client.get('/api/ai/conversations/?status=garbage')
        self.assertEqual(response.status_code, 400)
        self.assertIn('status', response.data)

    def test_should_sort_by_latest_activity_then_creation_time(self) -> None:
        # Three conversations seeded in this order:
        #   `early` (created first, no messages)
        #   `middle` (created second, no messages)
        #   `late` (created third, then receives a message — newest activity)
        # Expected order: late (has message), middle, early.
        early = _seed_conversation_with_messages(
            self.user, self.project, message_count=0,
        )
        middle = _seed_conversation_with_messages(
            self.user, self.project, message_count=0,
        )
        late = _seed_conversation_with_messages(
            self.user, self.project, message_count=0,
        )
        from django.utils import timezone
        late.last_message_at = timezone.now()
        late.save(update_fields=['last_message_at'])

        response = self.client.get('/api/ai/conversations/')
        ids = [row['id'] for row in response.data['results']]
        self.assertEqual(
            ids[:3], [str(late.id), str(middle.id), str(early.id)],
        )

    def test_pagination_envelope_includes_meta_fields(self) -> None:
        for _ in range(25):
            _seed_conversation_with_messages(self.user, self.project, message_count=0)
        response = self.client.get('/api/ai/conversations/')
        self.assertEqual(response.status_code, 200)
        # Custom paginator: page, page_size, total_pages alongside the
        # stock count/next/previous/results.
        self.assertEqual(response.data['page'], 1)
        self.assertEqual(response.data['page_size'], 20)
        self.assertEqual(response.data['total_pages'], 2)

    def test_pagination_respects_page_size_query_param(self) -> None:
        # Caller can ask for a smaller (or larger, up to max) page —
        # the paginator honours `?page_size=` and reflects it back in
        # the envelope so the FE can render the right number of items.
        for _ in range(15):
            _seed_conversation_with_messages(self.user, self.project, message_count=0)
        response = self.client.get('/api/ai/conversations/?page_size=5')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['page_size'], 5)
        self.assertEqual(len(response.data['results']), 5)
        self.assertEqual(response.data['total_pages'], 3)

    def test_pagination_caps_page_size_at_max(self) -> None:
        # Asking for an absurd page size is clamped to `max_page_size`
        # (100) so a stray client can't paginate the whole table at
        # once.
        for _ in range(3):
            _seed_conversation_with_messages(self.user, self.project, message_count=0)
        response = self.client.get('/api/ai/conversations/?page_size=999999')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['page_size'], 100)

    def test_channel_counts_returns_open_and_closed_totals(self) -> None:
        # 3 open + 2 closed channels for the same user/project.
        for _ in range(3):
            convo = Conversation.objects.create(
                kind=ConversationKind.CHANNEL,
                project=self.project,
                topic='open topic',
                title='open',
            )
            ConversationParticipant.objects.create(
                conversation=convo, user=self.user,
                role_in_convo=ParticipantRole.OWNER,
            )
        for _ in range(2):
            convo = Conversation.objects.create(
                kind=ConversationKind.CHANNEL,
                project=self.project,
                topic='closed topic',
                title='closed',
                status=ConversationStatus.CLOSED,
            )
            ConversationParticipant.objects.create(
                conversation=convo, user=self.user,
                role_in_convo=ParticipantRole.OWNER,
            )
        response = self.client.get(
            f'/api/ai/conversations/channel-counts/?project_id={self.project.id}',
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data, {'open': 3, 'closed': 2})


class MessageListPaginationTests(APITestCase):
    def setUp(self) -> None:
        self.user, self.project = _seed_user_and_project()
        self.client: APIClient
        self.client.force_authenticate(user=self.user)
        self.convo = _seed_conversation_with_messages(
            self.user, self.project, message_count=45,
        )

    def _url(self, **params: str) -> str:
        base = f'/api/ai/conversations/{self.convo.id}/messages/'
        if not params:
            return base
        return base + '?' + '&'.join(f'{k}={v}' for k, v in params.items())

    def test_should_paginate_messages(self) -> None:
        response = self.client.get(self._url())
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['count'], 45)
        self.assertEqual(len(response.data['results']), 20)
        self.assertIsNotNone(response.data['next'])

    def test_should_serve_third_page_with_remainder(self) -> None:
        response = self.client.get(self._url(page='3'))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data['results']), 5)
        self.assertIsNone(response.data['next'])

    def test_should_return_messages_newest_first(self) -> None:
        # Page 1 carries the latest reply so the chat UI can flip and
        # render without waiting for the full history.
        response = self.client.get(self._url())
        self.assertEqual(response.status_code, 200)
        texts = [r['content_blocks'][0]['text'] for r in response.data['results']]
        self.assertEqual(texts[0], 'msg 44')
        self.assertEqual(texts[-1], 'msg 25')

    def test_should_404_when_user_is_not_a_participant(self) -> None:
        outsider = CustomUser.objects.create_user(
            email='outsider@example.com', password='hunter22', first_name='Out',
        )
        self.client.force_authenticate(user=outsider)
        response = self.client.get(self._url())
        self.assertEqual(response.status_code, 404)


class MessageSendFailureTests(APITestCase):
    """An unexpected failure inside the agent run (e.g. a malformed
    provider request) must surface as a clean 502 — never a raw 500 that
    dumps the whole Django debug page into the frontend."""

    def setUp(self) -> None:
        self.user, self.project = _seed_user_and_project()
        self.client: APIClient
        self.client.force_authenticate(user=self.user)
        self.convo = _seed_conversation_with_messages(
            self.user, self.project, message_count=1,
        )

    def _post(self) -> object:
        return self.client.post(
            f'/api/ai/conversations/{self.convo.id}/messages/',
            data={'content': 'which tasks are assigned to me?'},
            format='json',
        )

    @patch('apps.ai.services.agent_service.AgentService.send_message')
    def test_should_502_with_clean_body_on_unexpected_provider_error(
        self, send_message,
    ) -> None:
        # Mimic anthropic.BadRequestError: a long, HTML-ish blob that the
        # FE cannot render. It must not reach the client verbatim.
        secret = 'tool_use ids were found without tool_result ' * 20
        send_message.side_effect = RuntimeError(secret)

        response = self._post()

        self.assertEqual(response.status_code, 502)
        self.assertIn("couldn't complete", str(response.data['detail']))
        self.assertNotIn(secret, str(response.data))

    @patch('apps.ai.services.agent_service.AgentService.send_message')
    def test_should_402_when_out_of_credits(self, send_message) -> None:
        # An out-of-credits QuotaExceeded must render as the structured
        # 402 the FE handles (top-up CTA) — not get swallowed into the
        # generic 502 by the catch-all.
        from apps.billing.exceptions import QuotaCheckResult, QuotaExceeded

        send_message.side_effect = QuotaExceeded(
            QuotaCheckResult(
                allowed=False,
                metric='ai_credits',
                current=1500,
                limit=1500,
                plan_slug='trial',
                has_topup_option=True,
            )
        )

        response = self._post()

        self.assertEqual(response.status_code, 402)
        self.assertEqual(response.data['code'], 'quota_exceeded')
        self.assertTrue(response.data['has_topup_option'])
