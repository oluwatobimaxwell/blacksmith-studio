"""`BillingDefaultsService` — seed a newly-created organization's billing
config with a starter low-balance alert threshold + a set of credit
budgets. Called from the org-create view; owners adjust everything later
in the billing UI.

Idempotent and non-destructive: it only stamps a still-unconfigured
wallet (threshold 0) and only seeds budgets when the org has none, so
re-running never clobbers an admin's own settings.
"""

from __future__ import annotations

from django.db import transaction

from apps.billing.defaults import SEEDED_LOW_BALANCE_THRESHOLD, seeded_budgets_for
from apps.billing.models import CreditBudget, CreditWallet


class BillingDefaultsService:
    @transaction.atomic
    def seed_for_organization(self, organization, *, created_by=None) -> None:
        self._seed_low_balance_threshold(organization)
        self._seed_budgets(organization, created_by)

    @staticmethod
    def _seed_low_balance_threshold(organization) -> None:
        # Only a wallet the owner hasn't configured yet (threshold 0).
        CreditWallet.objects.filter(
            organization=organization, low_balance_threshold=0,
        ).update(low_balance_threshold=SEEDED_LOW_BALANCE_THRESHOLD)

    @staticmethod
    def _seed_budgets(organization, created_by) -> None:
        if CreditBudget.objects.filter(organization=organization).exists():
            return
        CreditBudget.objects.bulk_create([
            CreditBudget(
                organization=organization,
                scope=scope,
                period_kind=period_kind,
                limit=limit,
                created_by=created_by,
            )
            for scope, period_kind, limit in seeded_budgets_for(organization.kind)
        ])
