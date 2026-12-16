"""The old per-project socket: it authenticates owners and forwards
whatever reaches the project group. What a sprint change sends now goes
over realtime v2; see `tests_live`.
"""

from __future__ import annotations

from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
from channels.testing import WebsocketCommunicator
from django.test import TransactionTestCase, override_settings

from apps.projects.models import (
    Archetype, Project, SetupPath, Specialization,
)
from apps.users.models import CustomUser

from apps.sprints.realtime import project_group_name


CHANNEL_OVERRIDE = override_settings(
    CHANNEL_LAYERS={
        'default': {'BACKEND': 'channels.layers.InMemoryChannelLayer'},
    },
)


def _seed_user_and_project():
    user = CustomUser.objects.create_user(
        email='owner@example.com', password='x', first_name='O',
    )
    project = Project.objects.create(
        user=user, name='P', archetype=Archetype.STARTUP_SENIOR,
        specialization=Specialization.FULLSTACK, setup_path=SetupPath.NEW,
    )
    return user, project


def _envelope(frame: dict) -> dict:
    """Wrap a client frame the way `RealtimeBus` does.

    The transport carries one routing key with the event nested
    inside; these tests publish straight onto the layer, so they have
    to build the same shape the bus would.
    """
    return {'type': 'realtime.event', 'event': frame}


@CHANNEL_OVERRIDE
class SprintEventsConsumerTests(TransactionTestCase):
    """End-to-end consumer tests using `WebsocketCommunicator`."""

    @staticmethod
    def _make_token(user: CustomUser) -> str:
        from rest_framework_simplejwt.tokens import AccessToken
        return str(AccessToken.for_user(user))

    async def _connect(self, project_id: str, token: str | None):
        from config.asgi import application
        url = f'/ws/sprints/{project_id}/'
        if token is not None:
            url += f'?token={token}'
        communicator = WebsocketCommunicator(application, url)
        connected, _ = await communicator.connect()
        return communicator, connected

    def test_should_reject_without_token(self) -> None:
        _, project = _seed_user_and_project()

        async def _run():
            comm, connected = await self._connect(str(project.id), None)
            try:
                self.assertFalse(connected)
            finally:
                await comm.disconnect()
        async_to_sync(_run)()

    def test_should_reject_when_user_does_not_own_project(self) -> None:
        _, project = _seed_user_and_project()
        other = CustomUser.objects.create_user(
            email='other@example.com', password='x', first_name='X',
        )
        token = self._make_token(other)

        async def _run():
            comm, connected = await self._connect(str(project.id), token)
            try:
                self.assertFalse(connected)
            finally:
                await comm.disconnect()
        async_to_sync(_run)()

    def test_should_accept_owner_and_forward_broadcasts(self) -> None:
        user, project = _seed_user_and_project()
        token = self._make_token(user)
        layer = get_channel_layer()
        group = project_group_name(project.id)
        project_id = str(project.id)
        connect = self._connect

        async def _run():
            comm, connected = await connect(project_id, token)
            try:
                assert connected
                ready = await comm.receive_json_from()
                # Send via the layer directly from this async context
                # — exercises the consumer's group handler in
                # isolation from the bus's sync-side guard.
                await layer.group_send(group, _envelope({
                    'type': 'sprint.event',
                    'action': 'task_status_changed',
                    'sprint_id': 'abc',
                    'project_id': project_id,
                    'payload': {'from': 'todo', 'to': 'in_progress'},
                }))
                msg = await comm.receive_json_from()
                return ready, msg
            finally:
                await comm.disconnect()

        ready, msg = async_to_sync(_run)()
        self.assertEqual(ready, {'type': 'ready'})
        self.assertEqual(msg['type'], 'sprint.event')
        self.assertEqual(msg['action'], 'task_status_changed')
        self.assertEqual(
            msg['payload'], {'from': 'todo', 'to': 'in_progress'},
        )

    def test_should_survive_a_type_nobody_handles(self) -> None:
        """A publisher naming a type this consumer has no method for
        used to raise inside Channels' dispatch and take the socket
        down with it — for every user on the project, not just the one
        the event concerned."""
        user, project = _seed_user_and_project()
        token = self._make_token(user)
        layer = get_channel_layer()
        group = project_group_name(project.id)
        project_id = str(project.id)
        connect = self._connect

        async def _run():
            comm, connected = await connect(project_id, token)
            try:
                assert connected
                await comm.receive_json_from()
                # Straight onto the layer with a routing key the
                # consumer has no method for — the shape that used to
                # raise inside dispatch and kill the socket.
                await layer.group_send(
                    group, {'type': 'nobody.handles.this'},
                )
                # The unknown one is dropped; the socket is still live
                # and still carrying the types it does know.
                await layer.group_send(group, _envelope(
                    {'type': 'comment.created', 'project_id': project_id},
                ))
                return await comm.receive_json_from()
            finally:
                await comm.disconnect()

        self.assertEqual(async_to_sync(_run)()['type'], 'comment.created')

    def test_should_forward_extended_event_types(self) -> None:
        user, project = _seed_user_and_project()
        token = self._make_token(user)
        layer = get_channel_layer()
        group = project_group_name(project.id)
        project_id = str(project.id)
        connect = self._connect

        extended_events = [
            {'type': 'performance.recorded', 'project_id': project_id},
            {'type': 'result.stamped', 'project_id': project_id},
            {'type': 'comment.created', 'project_id': project_id},
            {'type': 'comment.agent_typing_started', 'project_id': project_id},
            {'type': 'comment.agent_typing_stopped', 'project_id': project_id},
            {'type': 'pr_review.started', 'project_id': project_id},
            {'type': 'pr_review.finished', 'project_id': project_id},
        ]

        async def _run():
            comm, connected = await connect(project_id, token)
            try:
                assert connected
                await comm.receive_json_from()
                received = []
                for event in extended_events:
                    await layer.group_send(group, _envelope(event))
                    received.append(await comm.receive_json_from())
                return received
            finally:
                await comm.disconnect()

        received = async_to_sync(_run)()
        self.assertEqual(
            [msg['type'] for msg in received],
            [event['type'] for event in extended_events],
        )
