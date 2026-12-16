"""Putting a notification back to unread, and clearing one project's."""

from __future__ import annotations

import uuid

from django.utils import timezone
from rest_framework.test import APITestCase

from apps.notifications.enums import NotificationEvent
from apps.notifications.models import NotificationReceipt
from apps.users.models import CustomUser

BASE = '/api/notifications/receipts/'


class ReceiptReadStateTests(APITestCase):
    def setUp(self) -> None:
        self.user = CustomUser.objects.create_user(email='reader@example.com', password='x')
        self.client.force_authenticate(self.user)
        self.project = str(uuid.uuid4())

    def receipt(self, subject: str, *, project: str | None = None, read: bool = False) -> NotificationReceipt:
        return NotificationReceipt.objects.create(
            user=self.user, event_kind=NotificationEvent.TASK_ASSIGNED.value, subject_id=subject,
            title='t', context={'project_id': project} if project else {},
            read_at=timezone.now() if read else None,
        )

    def test_should_put_a_read_notification_back_to_unread(self) -> None:
        receipt = self.receipt('a', read=True)

        response = self.client.post(f'{BASE}{receipt.pk}/mark-unread/')

        receipt.refresh_from_db()
        self.assertEqual(response.status_code, 204)
        self.assertIsNone(receipt.read_at)

    def test_should_not_reach_someone_elses_notification(self) -> None:
        other = CustomUser.objects.create_user(email='other@example.com', password='x')
        receipt = NotificationReceipt.objects.create(
            user=other, event_kind=NotificationEvent.TASK_ASSIGNED.value, subject_id='b', title='t',
            read_at=timezone.now(),
        )

        self.assertEqual(self.client.post(f'{BASE}{receipt.pk}/mark-unread/').status_code, 404)
        receipt.refresh_from_db()
        self.assertIsNotNone(receipt.read_at)

    def test_should_clear_only_one_projects_notifications_when_asked(self) -> None:
        mine = self.receipt('c', project=self.project)
        elsewhere = self.receipt('d', project=str(uuid.uuid4()))

        self.client.post(f'{BASE}mark-all-read/?project_id={self.project}')

        mine.refresh_from_db()
        elsewhere.refresh_from_db()
        self.assertIsNotNone(mine.read_at)
        self.assertIsNone(elsewhere.read_at)

    def test_should_clear_everything_without_a_project(self) -> None:
        receipts = [self.receipt('e', project=self.project), self.receipt('f')]

        self.client.post(f'{BASE}mark-all-read/')

        for receipt in receipts:
            receipt.refresh_from_db()
            self.assertIsNotNone(receipt.read_at)
