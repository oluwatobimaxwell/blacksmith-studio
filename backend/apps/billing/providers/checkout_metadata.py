from __future__ import annotations

from typing import TYPE_CHECKING

from apps.billing.providers.checkout_kind import CheckoutKind

if TYPE_CHECKING:
    from apps.billing.services.subjects.billing_subject import BillingSubject

__all__ = ['CheckoutMetadata']


class CheckoutMetadata:
    """The metadata every checkout carries. The vendor echoes it back, and
    it is the only thread tying a payment to a workspace, so every provider
    writes it here, in one shape, as strings (Stripe takes nothing else)."""

    @staticmethod
    def of(subject: 'BillingSubject', kind: CheckoutKind | None = None, **fields) -> dict[str, str]:
        metadata = {'org_id': str(subject.organization.pk)}
        if kind is not None:
            metadata['kind'] = str(kind)
        metadata.update({key: '' if value is None else str(value) for key, value in fields.items()})
        return metadata
