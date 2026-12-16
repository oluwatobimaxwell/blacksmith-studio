from __future__ import annotations

import uuid

from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
from django.test import TransactionTestCase, override_settings

from apps.realtime_v2 import Channel, ChannelKind, EventType, RealtimeBus
from apps.realtime_v2.topic import Topic


@override_settings(
    CHANNEL_LAYERS={'default': {'BACKEND': 'channels.layers.InMemoryChannelLayer'}},
)
class RealtimeBusTests(TransactionTestCase):
    def test_should_have_one_topic_per_event_type(self) -> None:
        topics = [value for value in vars(RealtimeBus).values() if isinstance(value, Topic)]

        self.assertEqual(sorted(topic.event for topic in topics), sorted(EventType))

    def test_should_send_the_action_and_data_to_the_topic_channel(self) -> None:
        project_id = uuid.uuid4()
        layer = get_channel_layer()
        async_to_sync(layer.group_add)(Channel(ChannelKind.PROJECT, str(project_id)).group, 'listener')

        RealtimeBus.comment.publish(project_id, 'created', comment_id=uuid.UUID(int=1))

        frame = async_to_sync(layer.receive)('listener')['frame']
        self.assertEqual(frame, {
            'type': 'message',
            'channel': f'project:{project_id}',
            'event': 'comment',
            'data': {'action': 'created', 'comment_id': str(uuid.UUID(int=1))},
            'sender': None,
        })
