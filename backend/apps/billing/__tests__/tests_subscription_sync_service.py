"""`SubscriptionSyncService.sync_from_provider_event` — single writer
of `Subscription` rows. Tests cover both event shapes (subscription.*
and checkout.session.completed) and idempotency on replay."""

from __future__ import annotations

from datetime import datetime, timezone as dt_timezone
from unittest import mock

from django.test import TestCase

from apps.billing.providers.base import NormalizedEvent, SubjectRef
from apps.billing.providers.stripe import StripePaymentProvider
from apps.billing.services import BillingSubjectService, SubscriptionSyncService
from apps.billing.__tests__.factories import make_user


def _sub_payload(*, user_id: str, status='active', plan_slug='max') -> dict:
    return {
        'id': 'sub_synced',
        'status': status,
        'current_period_start': 1717718400,
        'current_period_end': 1720310400,
        'cancel_at_period_end': False,
        'trial_end': None,
        'items': {'data': [{'price': {'id': 'price_x'}}]},
        'metadata': {'user_id': user_id, 'plan_slug': plan_slug},
    }


def _subscription_event(user_id: str, **payload_overrides) -> NormalizedEvent:
    sub_payload = _sub_payload(user_id=user_id, **payload_overrides)
    return NormalizedEvent(
        provider='stripe',
        external_event_id='evt_sub_sync',
        event_type='customer.subscription.updated',
        kind='subscription_updated',
        subject_ref=SubjectRef(kind='user', id=user_id),
        payload={'data': {'object': sub_payload}},
    )


def _checkout_event(user_id: str, *, sub_id='sub_synced') -> NormalizedEvent:
    return NormalizedEvent(
        provider='stripe',
        external_event_id='evt_checkout',
        event_type='checkout.session.completed',
        kind='checkout_completed_subscription',
        subject_ref=SubjectRef(kind='user', id=user_id),
        payload={'data': {'object': {
            'id': 'cs_x', 'mode': 'subscription', 'subscription': sub_id,
            'metadata': {'user_id': user_id, 'plan_slug': 'max'},
        }}},
    )


class SyncFromSubscriptionEventTests(TestCase):
    def setUp(self) -> None:
        self.user = make_user(email='synced@x.io')
        self.subject = BillingSubjectService().for_user_subject(self.user)

    def test_updates_plan_status_period_and_provider_ids(self) -> None:
        event = _subscription_event(str(self.user.pk))
        result = SubscriptionSyncService().sync_from_provider_event(event)

        sub = self.subject.subscription
        sub.refresh_from_db()
        self.assertEqual(sub.plan_slug, 'max')
        self.assertEqual(sub.status, 'active')
        self.assertEqual(sub.provider, 'stripe')
        self.assertEqual(sub.provider_subscription_id, 'sub_synced')
        self.assertIsNotNone(sub.current_period_start)
        self.assertIsNotNone(sub.current_period_end)
        # Returned row points at the same DB row.
        self.assertIsNotNone(result)
        self.assertEqual(result.pk, sub.pk)

    def test_replay_is_idempotent_on_same_event(self) -> None:
        event = _subscription_event(str(self.user.pk))
        SubscriptionSyncService().sync_from_provider_event(event)
        # Status change between calls — second call wins.
        event2 = _subscription_event(str(self.user.pk), status='past_due')
        SubscriptionSyncService().sync_from_provider_event(event2)

        sub = self.subject.subscription
        sub.refresh_from_db()
        self.assertEqual(sub.status, 'past_due')

    def test_unknown_status_falls_back_to_active(self) -> None:
        event = _subscription_event(str(self.user.pk), status='made_up_status')
        SubscriptionSyncService().sync_from_provider_event(event)
        sub = self.subject.subscription
        sub.refresh_from_db()
        self.assertEqual(sub.status, 'active')

    def test_event_without_subject_ref_uses_subscription_metadata(self) -> None:
        sub_payload = _sub_payload(user_id=str(self.user.pk))
        event = NormalizedEvent(
            provider='stripe',
            external_event_id='evt_no_ref',
            event_type='customer.subscription.updated',
            kind='subscription_updated',
            subject_ref=None,  # missing!
            payload={'data': {'object': sub_payload}},
        )
        SubscriptionSyncService().sync_from_provider_event(event)
        sub = self.subject.subscription
        sub.refresh_from_db()
        self.assertEqual(sub.provider_subscription_id, 'sub_synced')


class SyncFromCheckoutCompletedTests(TestCase):
    def setUp(self) -> None:
        self.user = make_user(email='checkout-synced@x.io')
        self.subject = BillingSubjectService().for_user_subject(self.user)

    def test_fetches_subscription_via_provider_and_applies(self) -> None:
        event = _checkout_event(str(self.user.pk))
        retrieved = _sub_payload(user_id=str(self.user.pk), status='trialing')
        with mock.patch.object(
            StripePaymentProvider, 'retrieve_subscription', return_value=retrieved,
        ) as fetch:
            SubscriptionSyncService().sync_from_provider_event(event)

        fetch.assert_called_once_with('sub_synced')
        sub = self.subject.subscription
        sub.refresh_from_db()
        self.assertEqual(sub.status, 'trialing')
        self.assertEqual(sub.provider_subscription_id, 'sub_synced')

    def test_checkout_without_subscription_id_is_noop(self) -> None:
        event = _checkout_event(str(self.user.pk), sub_id='')
        result = SubscriptionSyncService().sync_from_provider_event(event)
        self.assertIsNone(result)
