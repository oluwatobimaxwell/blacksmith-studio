from __future__ import annotations

from apps.billing.exceptions import NoProviderSubscription

__all__ = ['SubscriptionBillingContract']


class SubscriptionBillingContract:
    """Tests every `SubscriptionBilling` inherits. Pair with
    `PaymentProviderContract` for its hooks."""

    def vendor_accepts_subscription_session(self, url: str):
        """A context in which the vendor answers a subscription checkout with `url`."""
        raise NotImplementedError

    def vendor_must_not_be_called(self):
        """A context in which any call to the vendor fails the test."""
        raise NotImplementedError

    def test_contract_should_send_the_buyer_to_the_vendors_plan_checkout(self) -> None:
        provider = self.make_provider()
        subject = self.make_subject()
        url = 'https://checkout.vendor.test/plan'

        with self.vendor_accepts_subscription_session(url):
            minted = provider.create_subscription_session(
                subject=subject, plan_slug='plus', interval='monthly',
                success_url='https://app.test/ok', cancel_url='https://app.test/no',
            )

        self.assertEqual(minted, url)

    def test_contract_should_not_call_the_vendor_to_cancel_nothing(self) -> None:
        subject = self.make_subject()

        with self.vendor_must_not_be_called():
            self.make_provider().cancel_subscription(subject=subject, at_period_end=True)

    def test_contract_should_not_call_the_vendor_to_move_nothing(self) -> None:
        subject = self.make_subject()

        with self.vendor_must_not_be_called():
            self.make_provider().move_to_price(subject=subject, price_id='price_new')

    def test_contract_should_refuse_a_preview_without_a_vendor_subscription(self) -> None:
        subject = self.make_subject()

        with self.vendor_must_not_be_called():
            with self.assertRaises(NoProviderSubscription):
                self.make_provider().preview_subscription_change(
                    subject=subject, plan_slug='max', interval='monthly',
                )
