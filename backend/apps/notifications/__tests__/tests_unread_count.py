"""The bell counts only what needs attention; digests stay in the inbox."""

from __future__ import annotations

from rest_framework.test import APITestCase

from apps.notifications.enums import NotificationEvent
from apps.notifications.models import NotificationReceipt
from apps.users.models import CustomUser

URL = '/api/notifications/receipts/unread-count/'


class UnreadCountTests(APITestCase):
    def setUp(self) -> None:
        self.user = CustomUser.objects.create_user(
            email='reader@example.com', password='x',
        )
        self.client.force_authenticate(self.user)

    def receipt(self, event: NotificationEvent, subject: str) -> NotificationReceipt:
        return NotificationReceipt.objects.create(
            user=self.user, event_kind=event.value, subject_id=subject,
            title='t',
        )

    def test_should_leave_digests_and_activity_off_the_badge(self) -> None:
        self.receipt(NotificationEvent.MORNING_DIGEST, '2026-10-01')
        self.receipt(NotificationEvent.TEAM_ACTIVITY_DIGEST, '2026-10-01')
        self.receipt(NotificationEvent.DOC_PUBLISHED, 'doc')
        self.receipt(NotificationEvent.TASK_ASSIGNED, 'task')
        self.receipt(NotificationEvent.PR_REVIEW_COMPLETED, 'task:sha')

        self.assertEqual(self.client.get(URL).json()['count'], 2)

    def test_should_keep_digests_in_the_inbox(self) -> None:
        self.receipt(NotificationEvent.MORNING_DIGEST, '2026-10-01')

        body = self.client.get('/api/notifications/receipts/').json()

        self.assertEqual(body['count'], 1)

    def test_should_not_count_a_read_receipt(self) -> None:
        receipt = self.receipt(NotificationEvent.MEETING_MISSED, 'call')
        receipt.read_at = receipt.created_at
        receipt.save(update_fields=['read_at'])

        self.assertEqual(self.client.get(URL).json()['count'], 0)
