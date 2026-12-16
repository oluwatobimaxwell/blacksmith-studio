"""`StripeSubscriptionItems` — reading and moving a subscription's items:
the plan's own, and the extra seats on a second item."""

from __future__ import annotations

__all__ = ['StripeSubscriptionItems']


class StripeSubscriptionItems:
    @staticmethod
    def _is_seat_item(item: dict) -> bool:
        return ((item.get('price') or {}).get('metadata') or {}).get('kind') == 'extra_seat'

    def _plan_item(self, subscription: dict) -> dict:
        return next(item for item in subscription['items']['data'] if not self._is_seat_item(item))

    def _seat_item(self, subscription: dict) -> dict | None:
        return next((item for item in subscription['items']['data'] if self._is_seat_item(item)), None)

    def _seat_count(self, subscription: dict) -> int:
        return int((self._seat_item(subscription) or {}).get('quantity') or 0)

    @staticmethod
    def _recurring_cents(subscription: dict) -> int:
        """What the subscription's items come to each period."""
        return sum(
            int(item['price'].get('unit_amount') or 0) * int(item.get('quantity') or 1)
            for item in subscription['items']['data']
        )

    def _resets_cycle(self, subscription: dict, interval: str) -> bool:
        """A move between monthly and yearly starts a new period today,
        which Stripe bills at once."""
        from apps.billing.services.prices.plan_price_sync import PlanPriceSync

        current = self._plan_item(subscription)['price'].get('recurring', {}).get('interval')
        return PlanPriceSync.INTERVALS.get(interval, interval) != current

    def _seat_items(self, subscription: dict, plan_slug: str, quantity: int) -> list[dict]:
        """The item changes that put the subscription on `quantity` extra
        seats; none when it already has them."""
        seats = self._seat_item(subscription)
        if seats is None:
            if quantity == 0:
                return []
            interval = self._plan_item(subscription)['price']['recurring']['interval']
            return [{'price': self._price_id_for(plan_slug, interval, kind='extra_seat'), 'quantity': quantity}]
        if quantity == seats.get('quantity'):
            return []
        return [{'id': seats['id'], 'deleted': True} if quantity == 0 else {'id': seats['id'], 'quantity': quantity}]

    def _items_on_plan(self, subscription: dict, plan_slug: str, interval: str, extra_seats: int | None = None) -> list[dict]:
        """The subscription's items moved to a plan: its own price, and
        the extra seats on that plan's extra-seat price, `extra_seats` of
        them or as many as now."""
        items = [{'id': self._plan_item(subscription)['id'], 'price': self._price_id_for(plan_slug, interval)}]
        seats = self._seat_item(subscription)
        # The count goes with the new price: Stripe resets it to 1 otherwise.
        quantity = (seats.get('quantity') or 1 if seats is not None else 0) if extra_seats is None else extra_seats
        if seats is not None and quantity == 0:
            items.append({'id': seats['id'], 'deleted': True})
        elif quantity:
            seat_price = self._price_id_for(plan_slug, interval, kind='extra_seat')
            items.append({**({'id': seats['id']} if seats is not None else {}), 'price': seat_price, 'quantity': quantity})
        return items
