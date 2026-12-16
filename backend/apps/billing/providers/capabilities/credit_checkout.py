from __future__ import annotations

from abc import abstractmethod
from typing import TYPE_CHECKING

from apps.billing.providers.capabilities.capability import Capability

if TYPE_CHECKING:
    from apps.billing.services.subjects.billing_subject import BillingSubject

__all__ = ['CreditCheckout']


class CreditCheckout(Capability):
    """One-off credit top-ups on a page the vendor hosts."""

    LABEL = 'credit top-ups'

    @abstractmethod
    def create_credit_session(
        self,
        *,
        subject: 'BillingSubject',
        credits: int,
        success_url: str,
        cancel_url: str,
    ) -> str:
        """A URL to send the buyer to. The purchase is settled by webhook,
        never by the buyer coming back."""
