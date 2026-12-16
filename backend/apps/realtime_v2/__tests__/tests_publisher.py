from __future__ import annotations

import asyncio
import datetime
import uuid
from unittest import mock

from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
from django.db import transaction
from django.test import TransactionTestCase, override_settings

from apps.realtime_v2 import Channel, ChannelKind, ChannelPublisher, EventType

CHANNEL = Channel(ChannelKind.PROJECT, str(uuid.uuid4()))


@override_settings(
    CHANNEL_LAYERS={'default': {'BACKEND': 'channels.layers.InMemoryChannelLayer'}},
)
class ChannelPublisherTests(TransactionTestCase):
    def setUp(self) -> None:
        self.layer = get_channel_layer()
        self.listener = async_to_sync(self.layer.new_channel)()
        async_to_sync(self.layer.group_add)(CHANNEL.group, self.listener)

    def _receive(self, timeout: float = 0.5):
        async def _go():
            try:
                return await asyncio.wait_for(self.layer.receive(self.listener), timeout)
            except asyncio.TimeoutError:
                return None

        return async_to_sync(_go)()

    def test_should_send_only_once_the_transaction_commits(self) -> None:
        with transaction.atomic():
            ChannelPublisher.publish(CHANNEL, EventType.TASK_WORK)
            before_commit = self._receive(timeout=0.1)

        self.assertIsNone(before_commit)
        frame = self._receive()['frame']
        self.assertEqual(frame['event'], 'task_work')

    def test_should_send_nothing_when_the_transaction_rolls_back(self) -> None:
        with self.assertRaises(RuntimeError), transaction.atomic():
            ChannelPublisher.publish(CHANNEL, EventType.TASK_WORK)
            raise RuntimeError

        self.assertIsNone(self._receive(timeout=0.1))

    def test_should_turn_uuids_and_datetimes_into_plain_json(self) -> None:
        task_id = uuid.uuid4()
        at = datetime.datetime(2026, 9, 23, 12, 0, tzinfo=datetime.UTC)

        ChannelPublisher.publish(CHANNEL, EventType.TASK_WORK, {'id': task_id, 'at': at})

        self.assertEqual(
            self._receive()['frame']['data'],
            {'id': str(task_id), 'at': '2026-09-23T12:00:00Z'},
        )

    def test_should_log_instead_of_raising_when_the_send_fails(self) -> None:
        with mock.patch.object(self.layer, 'group_send', side_effect=ConnectionError('redis down')), \
                self.assertLogs('apps.realtime_v2', level='ERROR'):
            ChannelPublisher.publish(CHANNEL, EventType.TASK_WORK)

    def test_should_log_instead_of_raising_on_data_that_cannot_be_json(self) -> None:
        with self.assertLogs('apps.realtime_v2', level='ERROR'):
            ChannelPublisher.publish(CHANNEL, EventType.TASK_WORK, {'thing': object()})

    def test_should_schedule_the_send_on_a_thread_that_has_a_running_loop(self) -> None:
        async def _go():
            ChannelPublisher._send_now(CHANNEL, EventType.TASK_WORK, {'n': 1})
            return await asyncio.wait_for(self.layer.receive(self.listener), 1)

        received = asyncio.run(_go())

        self.assertEqual(received['frame']['data'], {'n': 1})
