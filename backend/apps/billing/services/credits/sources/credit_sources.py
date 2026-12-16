"""`CreditSources`: which source pays for a workspace's AI work."""

from __future__ import annotations

from apps.billing.mode import is_credit_mode_for, is_usage_mode_for
from apps.billing.services.credits.sources.credit_source import CreditSource
from apps.billing.services.credits.sources.plan_credits import PlanCredits
from apps.billing.services.credits.sources.uncapped_credits import UncappedCredits
from apps.billing.services.credits.sources.wallet_credits import WalletCredits
from apps.billing.services.subscriptions.workspace_standing import WorkspaceStanding

__all__ = ['CreditSources']


class CreditSources:
    @staticmethod
    def for_standing(standing: WorkspaceStanding) -> CreditSource:
        subject = standing.subject
        if is_usage_mode_for(subject.organization):
            return UncappedCredits(subject)
        if is_credit_mode_for(subject.organization) or standing.refusal is not None:
            return WalletCredits(subject)
        return PlanCredits(subject)
