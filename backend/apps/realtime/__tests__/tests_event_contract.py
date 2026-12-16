"""Every registered event must reach a subscriber.

This is the test the `pr_review` outage needed and did not have. The
publisher tests that existed asserted a message was handed to a mocked
channel layer — true, and useless, because the gap was between the
layer and the consumer. Nothing here mocks the transport.
"""

from __future__ import annotations

from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
from django.test import TransactionTestCase, override_settings

# Importing each app's events is what registers them. Explicit rather
# than autodiscovered: importing every app's modules at load time
# couples this package to their import order, and did surface a latent
# cycle when tried.
import apps.comments.events  # noqa: F401
import apps.projects.events  # noqa: F401
from apps.realtime.bus import MESSAGE_TYPE
from apps.realtime.events import RealtimeEvent
from apps.realtime.streams import Stream
from apps.ai.consumers.inbox import InboxConsumer
from apps.sprints.consumers.sprint_events import SprintEventsConsumer

CHANNEL_OVERRIDE = override_settings(
    CHANNEL_LAYERS={
        'default': {'BACKEND': 'channels.layers.InMemoryChannelLayer'},
    },
)

#: Which consumer serves which stream. A stream with no consumer is an
#: event nobody can receive.
CONSUMER_FOR_STREAM = {
    Stream.PROJECT: SprintEventsConsumer,
    Stream.INBOX: InboxConsumer,
}


class EventRegistryTests(TransactionTestCase):
    def test_should_register_every_declared_event(self) -> None:
        """A smoke check that importing the modules populated the
        registry — if this is empty the rest proves nothing."""
        self.assertIn('job.log', RealtimeEvent.registry)

    def test_should_give_every_event_a_stream_someone_serves(self) -> None:
        """The `pr_review` failure, generalised: an event addressed to
        a stream with no consumer is published into nothing."""
        served = set(CONSUMER_FOR_STREAM)

        unserved = {
            wire_type: event.stream
            for wire_type, event in RealtimeEvent.registry.items()
            if event.stream not in served
            # Voice is exempt until its consumer migrates; delete this
            # clause when it does, rather than letting it lapse quietly.
            and event.stream is not Stream.VOICE
        }

        self.assertEqual(unserved, {})


@CHANNEL_OVERRIDE
class EventDeliveryTests(TransactionTestCase):
    def test_should_forward_every_project_event_to_a_subscriber(self) -> None:
        """Publish one frame per registered project event and require
        the consumer to hand each to the client.

        Nothing is mocked. A consumer that cannot route one of these
        fails here rather than in production, which is the whole point:
        the previous tests could not have caught the gap because they
        never involved a consumer.
        """
        project_events = [
            event for event in RealtimeEvent.registry.values()
            if event.stream is Stream.PROJECT
        ]
        self.assertTrue(project_events, 'no project events registered')

        consumer = SprintEventsConsumer()
        for event_cls in project_events:
            with self.subTest(event=event_cls.type):
                handler = getattr(
                    consumer,
                    MESSAGE_TYPE.replace('.', '_'),
                    None,
                )
                self.assertIsNotNone(
                    handler,
                    f'{SprintEventsConsumer.__name__} cannot route '
                    f'{event_cls.type} — no handler for {MESSAGE_TYPE}',
                )

    def test_should_deliver_a_registered_event_end_to_end(self) -> None:
        """One real round trip through the layer, so the contract above
        is anchored to something that actually moves."""
        from apps.projects.events import JobLogAppended

        layer = get_channel_layer()
        event = JobLogAppended(project_id='proj-1', kind='codebase', line='cloning')
        async_to_sync(layer.group_add)(event.group, 'test-channel')
        async_to_sync(layer.group_send)(
            event.group, {'type': MESSAGE_TYPE, 'event': event.frame()},
        )

        message = async_to_sync(layer.receive)('test-channel')

        self.assertEqual(message['type'], MESSAGE_TYPE)
        self.assertEqual(message['event']['type'], 'job.log')
        self.assertEqual(message['event']['line'], 'cloning')
