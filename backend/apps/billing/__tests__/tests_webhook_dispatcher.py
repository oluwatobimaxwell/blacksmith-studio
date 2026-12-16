"""`WebhookDispatcher` hands an event to the handler for its kind."""

from __future__ import annotations

from unittest import mock

from django.test import SimpleTestCase

from apps.billing.providers.base import NormalizedEvent
from apps.billing.services import WebhookDispatcher
from apps.billing.services.webhooks.handlers.noop_handler import NoopHandler


def _make_event(kind: str = 'subscription_updated') -> NormalizedEvent:
    return NormalizedEvent(
        provider='stripe',
        external_event_id='evt_x',
        event_type='customer.subscription.updated',
        kind=kind,
        subject_ref=None,
        payload={},
    )


class WebhookDispatcherTests(SimpleTestCase):
    def test_should_hand_an_event_to_the_handler_for_its_kind(self) -> None:
        handler = mock.Mock()
        event = _make_event('subscription_updated')
        with mock.patch.dict(WebhookDispatcher.HANDLERS, {'subscription_updated': handler}):
            WebhookDispatcher().dispatch(event)
        handler.return_value.handle.assert_called_once_with(event)

    def test_unregistered_kind_falls_through_to_noop(self) -> None:
        # `unknown` is the canonical fallback Stripe events get mapped to
        # when the type isn't in the registry. No real handler is — and
        # never will be — registered for it.
        with mock.patch.object(NoopHandler, 'handle') as handle:
            WebhookDispatcher().dispatch(_make_event('unknown'))
        handle.assert_called_once()
