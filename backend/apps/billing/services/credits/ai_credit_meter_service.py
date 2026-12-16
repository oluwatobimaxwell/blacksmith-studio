"""`AICreditMeterService` — billing-side credit primitives.

Surfaces don't call these directly for AI work; they go through
`apps.ai.framework.models.AIModel` methods, which know each model's
profile-specific rates and delegate here.
"""

from __future__ import annotations

from typing import TYPE_CHECKING

from django.conf import settings

from apps.billing.exceptions import QuotaExceeded
from apps.billing.services.quota.quota_service import QuotaService
from apps.billing.services.subjects.billing_subject import BillingSubject
from apps.billing.services.subjects.billing_subject_service import BillingSubjectService

if TYPE_CHECKING:
    from apps.users.models import CustomUser


class AICreditMeterService:
    def __init__(
        self,
        *,
        quota: QuotaService | None = None,
        subjects: BillingSubjectService | None = None,
    ) -> None:
        self._quota = quota or QuotaService()
        self._subjects = subjects or BillingSubjectService()

    def charge_with_spillover(
        self, user: 'CustomUser', amount: int, *, project=None, organization=None,
    ) -> int:
        """Best-effort drain — returns overrun (credits not debited).
        Never raises; the call already happened."""
        if not settings.BILLING_ENABLED or amount <= 0:
            return 0
        subject = self._subject_for(user, project, organization)
        if subject.pays_nothing:
            return 0
        return self._quota.spend_ai_credits(subject, amount=amount, user=user, project=project)

    def precheck(
        self, user: 'CustomUser', amount: int, *, project=None, organization=None,
    ) -> None:
        """Affordability peek. Raises `QuotaExceeded` if the payer
        can't afford `amount` right now; does not lock the credit."""
        if not settings.BILLING_ENABLED or amount <= 0:
            return
        subject = self._subject_for(user, project, organization)
        if subject.pays_nothing:
            return
        result = self._quota.check_ai_credits_available(subject, amount, user=user, project=project)
        if not result.allowed:
            raise QuotaExceeded(result)

    def _subject_for(
        self, user: 'CustomUser', project=None, organization=None,
    ) -> BillingSubject:
        """The workspace named for a turn outside any project pays first, such as a hiring team for its talent
        partner; otherwise the project's, or the caller's own. The platform workspace is named for work we give
        away, and every charge and check above skips it."""
        if organization is not None and project is None:
            return self._subjects.for_organization(organization)
        return self._subjects.for_project(user, project)
