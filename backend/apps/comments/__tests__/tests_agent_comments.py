"""Something an agent says on a thread of its own accord reaches an open thread live, as a reply does."""

from __future__ import annotations

import asyncio

from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
from django.db import transaction
from django.test import TransactionTestCase, override_settings

from apps.realtime_v2 import Channel, ChannelKind
from services.developer.review.delivery.commentary import TaskCommentary

from apps.comments.models import Comment
from apps.comments.agent_comments import AgentComments
from apps.comments.__tests__._factories import make_project, make_sprint, make_task, make_user


@override_settings(
    CHANNEL_LAYERS={'default': {'BACKEND': 'channels.layers.InMemoryChannelLayer'}},
)
class AgentCommentsTests(TransactionTestCase):
    def setUp(self) -> None:
        self.project = make_project(make_user())
        self.task = make_task(make_sprint(self.project))
        self.layer = get_channel_layer()
        async_to_sync(self.layer.group_add)(Channel(ChannelKind.PROJECT, str(self.project.id)).group, 'listener')

    def receive(self) -> dict | None:
        """The next frame on the project's channel, or None when nothing arrives within a second."""
        async def next_frame():
            try:
                return (await asyncio.wait_for(self.layer.receive('listener'), timeout=1))['frame']
            except asyncio.TimeoutError:
                return None
        return async_to_sync(next_frame)()

    def test_should_save_the_comment_and_tell_the_project_it_was_created(self) -> None:
        comment = AgentComments.post_on(self.task, agent_slug='lars', body='Reviewed #4. Nothing blocking.')

        frame = self.receive()
        self.assertEqual((frame['event'], frame['data']['action']), ('comment', 'created'))
        self.assertEqual(frame['data']['comment_id'], str(comment.id))
        self.assertEqual((frame['data']['subject_type'], frame['data']['subject_id']), ('task', str(self.task.id)))
        self.assertEqual(Comment.objects.get(pk=comment.pk).author_agent_slug, 'lars')

    def test_should_announce_nothing_when_the_comment_is_rolled_back(self) -> None:
        with self.assertRaises(RuntimeError), transaction.atomic():
            AgentComments.post_on(self.task, agent_slug='lars', body='Never kept.')
            raise RuntimeError('rolled back')

        self.assertFalse(Comment.objects.exists())
        self.assertIsNone(self.receive())

    def test_should_announce_the_review_lars_mirrors_on_the_task(self) -> None:
        comment = TaskCommentary(self.task).record_note('I did not re-read this: the branch has not moved.')

        frame = self.receive()
        self.assertEqual((frame['data']['action'], frame['data']['comment_id']), ('created', str(comment.id)))
