"""Per-project WebSocket consumer for sprint + task event streams.

A client subscribes to one project at a time at
`/ws/sprints/<project_id>/?token=<JWT>` and receives every
`SprintEvent` produced on that project — sprint lifecycle changes,
membership tweaks, task status moves, GitHub-link updates, etc. The
service layer fans these events out via `apps.sprints.realtime`.

Auth follows the same pattern as `VoiceCallConsumer`: a JWT in the
query string is exchanged for a `CustomUser`, and the consumer
rejects the connection if the user doesn't own the named project.
"""

from __future__ import annotations

import logging

from channels.generic.websocket import AsyncJsonWebsocketConsumer

from apps.ai.consumers.auth import authenticate_from_scope
from apps.projects.models import Project

from apps.sprints.realtime import project_group_name

logger = logging.getLogger('apps.sprints.realtime')


class SprintEventsConsumer(AsyncJsonWebsocketConsumer):
    group_name: str = ''

    async def connect(self) -> None:
        user = await authenticate_from_scope(self.scope)
        if user is None:
            await self.close(code=4401)
            return

        project_id = self.scope['url_route']['kwargs']['project_id']
        owns = await self._owns_project(user.id, project_id)
        if not owns:
            await self.close(code=4404)
            return

        self.group_name = project_group_name(project_id)
        await self.channel_layer.group_add(self.group_name, self.channel_name)
        await self.accept()
        await self.send_json({'type': 'ready'})

    async def disconnect(self, code: int) -> None:
        if self.group_name:
            try:
                await self.channel_layer.group_discard(
                    self.group_name, self.channel_name,
                )
            except Exception:
                logger.exception('group_discard failed for %s', self.group_name)

    async def realtime_event(self, message: dict) -> None:
        """Forward any registered event to the client.

        One handler, not one per type. The transport carries every
        event under a single routing key (`RealtimeBus.MESSAGE_TYPE`),
        so a publisher can no longer name a method this consumer has
        to independently grow — which is what dropped this socket
        every time a PR review started.
        """
        await self.send_json(message['event'])

    async def dispatch(self, message: dict) -> None:
        """Route a group message, dropping one nobody here handles.

        Channels' own `dispatch` raises `ValueError` for an unknown
        type, and that exception kills the socket. This group is a
        shared bus — sprints, performance, comments and github all
        publish onto it — so a publisher naming a type before this
        consumer grows the matching method took down the live feed for
        every user on the project rather than losing one message. That
        is exactly what `pr_review.started` did.

        Dropping is safe here because these events are cache
        invalidation hints, not data: the client refetches on the next
        one it does understand. The warning is loud because a message
        arriving with nowhere to go is still a wiring bug — it just
        should not be an outage.
        """
        try:
            await super().dispatch(message)
        except ValueError:
            logger.warning(
                'no handler on %s for group message type %r',
                type(self).__name__, message.get('type'),
            )

    @staticmethod
    async def _owns_project(user_id, project_id: str) -> bool:
        return await Project.objects.filter(
            id=project_id, user_id=user_id,
        ).aexists()
