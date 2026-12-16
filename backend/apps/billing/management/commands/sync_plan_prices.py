"""Publish every plan price to each vendor that should carry it.

Saving a price in the admin console does this for that price. Run this
once when a deployment first needs vendor prices (switching to plan
mode, adding a provider), or to repair after a vendor outage.
Idempotent: a vendor price already at the right amount is left alone.

Usage:
  python manage.py sync_plan_prices
"""

from __future__ import annotations

from django.core.management.base import BaseCommand

from apps.billing.services import PlanPriceSync


class Command(BaseCommand):
    help = 'Publish plan prices to every configured payment provider that syncs prices.'

    def handle(self, *args, **options) -> None:
        published = PlanPriceSync().sync_all()
        for row in published:
            self.stdout.write(f'{row.provider}: {row.plan_price.plan.slug} {row.plan_price.interval} → {row.external_id}')
        self.stdout.write(self.style.SUCCESS(f'{len(published)} price(s) published.'))
