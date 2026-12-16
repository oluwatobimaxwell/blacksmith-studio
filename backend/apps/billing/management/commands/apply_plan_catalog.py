"""Create or update the listed plans to match the catalogue in code.

Each plan is saved through the plan editor, so new or changed prices are
published to the vendors as a save in the admin console would. Then any
price no vendor has yet is published: a database that started from the
catalogue wrote its prices without publishing them, and with nothing to
change it would never publish them. Trials and staff-assigned plans are
left alone. Run once after a catalogue change; `--dry-run` lists what
would change.

Usage:
  python manage.py apply_plan_catalog --dry-run
  python manage.py apply_plan_catalog
"""

from __future__ import annotations

from django.core.management import call_command
from django.core.management.base import BaseCommand

from apps.billing.services.plans.plan_catalog_apply import PlanCatalogApply


class Command(BaseCommand):
    help = 'Create or update the listed plans to match the catalogue in code.'

    def add_arguments(self, parser) -> None:
        parser.add_argument('--dry-run', action='store_true', help='List the changes without making them.')

    def handle(self, *args, dry_run: bool = False, **options) -> None:
        catalogue = PlanCatalogApply()
        changes = catalogue.changes() if dry_run else catalogue.apply()
        for change in changes:
            self.stdout.write(f'{change.action} {change.slug}')
            for name, (was, now) in change.fields.items():
                self.stdout.write(f'    {name}: {was} → {now}')
        verb = 'would change' if dry_run else 'changed'
        self.stdout.write(self.style.SUCCESS(f'{len(changes)} plan(s) {verb}.'))
        if dry_run:
            return
        call_command('sync_plan_prices', stdout=self.stdout)
