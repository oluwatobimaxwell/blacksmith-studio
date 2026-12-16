"""Comment events on the v2 project channel, as the browser receives them."""

from __future__ import annotations

from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
from django.test import TransactionTestCase, override_settings

from apps.realtime_v2 import Channel, ChannelKind

from apps.comments.realtime import (
    broadcast_agent_typing_started,
    broadcast_agent_typing_stopped,
    broadcast_comment_created,
)
from apps.comments.subjects import subjects
from apps.comments.__tests__._factories import make_project, make_sprint, make_task, make_task_comment, make_user


@override_settings(
    CHANNEL_LAYERS={'default': {'BACKEND': 'channels.layers.InMemoryChannelLayer'}},
)
class CommentV2BroadcastTests(TransactionTestCase):
    def setUp(self) -> None:
        user = make_user()
        self.project = make_project(user)
        self.task = make_task(make_sprint(self.project))
        self.subject = subjects.resolve('task', self.task.id)
        self.comment = make_task_comment(self.task, author=user)
        self.layer = get_channel_layer()
        group = Channel(ChannelKind.PROJECT, str(self.project.id)).group
        async_to_sync(self.layer.group_add)(group, 'listener')

    def _frame(self) -> dict:
        return async_to_sync(self.layer.receive)('listener')['frame']

    def test_should_send_each_step_as_a_comment_event(self) -> None:
        broadcast_agent_typing_started(subject=self.subject, triggering=self.comment, agent_slug='tunde')
        broadcast_agent_typing_stopped(
            subject=self.subject, triggering=self.comment, agent_slug='tunde', reason='no_reply',
        )
        broadcast_comment_created(subject=self.subject, comment=self.comment)

        frames = [self._frame() for _ in range(3)]

        self.assertEqual({frame['event'] for frame in frames}, {'comment'})
        self.assertEqual(
            [frame['data']['action'] for frame in frames],
            ['agent_typing_started', 'agent_typing_stopped', 'created'],
        )
        for frame in frames:
            self.assertEqual(frame['channel'], f'project:{self.project.id}')
            self.assertEqual(frame['data']['subject_type'], 'task')
            self.assertEqual(frame['data']['subject_id'], str(self.task.id))
        self.assertEqual(frames[0]['data']['agent']['slug'], 'tunde')
        self.assertEqual(frames[1]['data']['reason'], 'no_reply')
        self.assertEqual(frames[2]['data']['comment_id'], str(self.comment.id))
