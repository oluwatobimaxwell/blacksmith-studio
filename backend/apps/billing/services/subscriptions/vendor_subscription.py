"""`VendorSubscription`: a subscription as its vendor describes it, in the shape every provider hands over."""

from __future__ import annotations

from dataclasses import dataclass

from apps.billing.enums import PriceKind, SubscriptionStatus
from apps.billing.models import ProviderPrice
from apps.billing.providers import SubjectRef

__all__ = ['VendorSubscription']


@dataclass(frozen=True)
class VendorSubscription:
    provider: str
    data: dict

    @property
    def id(self) -> str:
        return self.data.get('id') or ''

    @property
    def customer_id(self) -> str:
        return self.data.get('customer') or ''

    @property
    def status(self) -> str:
        raw = self.data.get('status', '')
        return raw if raw in SubscriptionStatus.values else SubscriptionStatus.ACTIVE

    @property
    def cancel_at_period_end(self) -> bool:
        return bool(self.data.get('cancel_at_period_end'))

    @property
    def items(self) -> list[dict]:
        return (self.data.get('items') or {}).get('data') or []

    @property
    def extra_seats(self) -> int:
        return sum(int(item.get('quantity') or 0) for item in self.items if self._is_seat(item))

    @property
    def provider_price(self) -> ProviderPrice | None:
        """The price its plan is on, when we made it."""
        plan_item = next((item for item in self.items if not self._is_seat(item)), None)
        if plan_item is None:
            return None
        price = plan_item.get('price')
        price_id = price.get('id') if isinstance(price, dict) else price
        return ProviderPrice.objects.filter(provider=self.provider, external_id=price_id).first() if price_id else None

    @property
    def plan_slug(self) -> str | None:
        """The price says the plan; metadata only for prices we never made.
        Metadata is set after a paid change applies, so an event sent
        between the two still carries the old slug."""
        price = self.provider_price
        if price is not None:
            return price.plan_price.plan.slug
        return self._metadata.get('plan_slug') if self.items else None

    @property
    def subject_ref(self) -> SubjectRef:
        if self._metadata.get('org_id'):
            return SubjectRef(kind='organization', id=str(self._metadata['org_id']))
        if self._metadata.get('user_id'):
            return SubjectRef(kind='user', id=str(self._metadata['user_id']))
        raise ValueError('Subscription event has no subject metadata.')

    @property
    def _metadata(self) -> dict:
        return self.data.get('metadata') or {}

    @staticmethod
    def _is_seat(item: dict) -> bool:
        """An item on an extra seat's price, which `PlanPriceSync` marks."""
        price = item.get('price')
        return isinstance(price, dict) and (price.get('metadata') or {}).get('kind') == PriceKind.EXTRA_SEAT
