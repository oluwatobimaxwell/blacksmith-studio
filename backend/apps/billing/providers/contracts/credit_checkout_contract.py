from __future__ import annotations

__all__ = ['CreditCheckoutContract']


class CreditCheckoutContract:
    """Tests every `CreditCheckout` inherits. Pair with
    `PaymentProviderContract` for its hooks."""

    def vendor_accepts_credit_session(self, url: str):
        """A context in which the vendor answers a credit checkout with `url`."""
        raise NotImplementedError

    def test_contract_should_send_the_buyer_to_the_vendors_checkout(self) -> None:
        provider = self.make_provider()
        subject = self.make_subject()
        url = 'https://checkout.vendor.test/credits'

        with self.vendor_accepts_credit_session(url):
            minted = provider.create_credit_session(
                subject=subject, credits=max(provider.min_credits, 1_000),
                success_url='https://app.test/ok', cancel_url='https://app.test/no',
            )

        self.assertEqual(minted, url)
