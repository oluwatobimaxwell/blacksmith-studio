"""`BillingSubject`: the workspace a charge, a plan or a credit belongs to."""

from __future__ import annotations

from dataclasses import dataclass
from typing import TYPE_CHECKING

from apps.billing.models import CreditWallet, Subscription

if TYPE_CHECKING:
    from apps.organizations.models import Organization

__all__ = ['BillingSubject']


@dataclass(frozen=True)
class BillingSubject:
    organization: 'Organization'

    @property
    def pays_nothing(self) -> bool:
        """The platform workspace, which holds the AI work we give away, and a listed company, which has no plan: never charged."""
        return self.organization.is_platform or self.organization.is_listed

    @property
    def subscription(self):
        return Subscription.objects.get_for_subject(self)

    @property
    def has_subscription(self) -> bool:
        """Every workspace the workspace service made has one; a bare row
        does not, and has no plan to hold it to."""
        return Subscription.objects.filter(organization=self.organization).exists()

    @property
    def wallet(self):
        return CreditWallet.objects.get_for_subject(self)
