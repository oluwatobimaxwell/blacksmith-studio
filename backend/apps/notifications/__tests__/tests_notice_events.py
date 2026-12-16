"""What a person's open tabs hear about their notifications: one arriving, and some being read or put back."""

from __future__ import annotations

import uuid
from unittest import mock

from django.test import TestCase
from django.utils import timezone

from apps.notifications.enums import NotificationEvent
from apps.notifications.models import NotificationReceipt
from apps.notifications.services import NotificationDispatcher, NotificationReceipts
from apps.users.models import CustomUser

BUS = 'apps.notifications.services.notice_events.RealtimeBus'


class NoticeEventsTests(TestCase):
    def setUp(self) -> None:
        self.user = CustomUser.objects.create_user(email='reader@example.com', password='x')
        self.project = str(uuid.uuid4())
        patcher = mock.patch(BUS)
        self.bus = patcher.start()
        self.addCleanup(patcher.stop)

    def receipt(self, subject: str, *, read: bool = False) -> NotificationReceipt:
        return NotificationReceipt.objects.create(
            user=self.user, event_kind=NotificationEvent.TASK_ASSIGNED.value, subject_id=subject, title='t',
            context={'project_id': self.project}, read_at=timezone.now() if read else None,
        )

    def sent(self) -> list[tuple]:
        return [call.args for call in self.bus.notice.publish.call_args_list]

    def test_should_tell_the_person_when_a_notification_arrives(self) -> None:
        with mock.patch('apps.notifications.tasks.deliver.deliver_notification.delay'):
            receipt = NotificationDispatcher().dispatch(
                user=self.user, event=NotificationEvent.TASK_ASSIGNED, subject_id='a',
                context={'project_id': self.project},
            )

        self.bus.notice.publish.assert_called_once_with(
            self.user.id, 'arrived', project_id=self.project, id=str(receipt.id), kind=receipt.event_kind,
            title=receipt.title, body=receipt.body, action_url=receipt.action_url,
        )

    def test_should_tell_the_person_when_one_is_read_or_put_back(self) -> None:
        unread, read = self.receipt('a'), self.receipt('b', read=True)

        NotificationReceipts(self.user).mark_read(str(unread.pk))
        NotificationReceipts(self.user).mark_unread(str(read.pk))

        self.assertEqual(self.sent(), [(self.user.id, 'read'), (self.user.id, 'read')])

    def test_should_say_nothing_when_marking_changes_nothing(self) -> None:
        read, unread = self.receipt('a', read=True), self.receipt('b')

        NotificationReceipts(self.user).mark_read(str(read.pk))
        NotificationReceipts(self.user).mark_unread(str(unread.pk))
        NotificationReceipts(self.user).mark_all_read(str(uuid.uuid4()))

        self.assertEqual(self.sent(), [])

    def test_should_tell_the_person_once_when_all_are_read(self) -> None:
        self.receipt('a')
        self.receipt('b')

        self.assertEqual(NotificationReceipts(self.user).mark_all_read(self.project), 2)
        self.assertEqual(self.sent(), [(self.user.id, 'read')])

    def test_should_say_whether_the_receipt_is_theirs(self) -> None:
        read = self.receipt('a', read=True)

        self.assertTrue(NotificationReceipts(self.user).mark_read(str(read.pk)))
        self.assertFalse(NotificationReceipts(self.user).mark_unread(str(uuid.uuid4())))
