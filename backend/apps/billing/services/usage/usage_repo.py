from django.db.models import F

from apps.billing.models import UsageCounter
from apps.billing.services.subjects.billing_subject import BillingSubject
from apps.billing.services.usage.periods import Periods


class UsageRepo:
    def current(
        self,
        subject: BillingSubject,
        metric: str,
        *,
        period_kind: str,
        scope_id=None,
    ) -> int:
        lookup = {
            **self._subject_lookup(subject),
            'metric': metric,
            'period_kind': period_kind,
            'period_start': Periods.start_for(period_kind),
            'scope_id': scope_id,
        }
        counter = UsageCounter.objects.filter(**lookup).first()
        return counter.count if counter else 0

    def increment(
        self,
        subject: BillingSubject,
        metric: str,
        amount: int,
        *,
        period_kind: str,
        scope_id=None,
    ) -> None:
        lookup = {
            **self._subject_lookup(subject),
            'metric': metric,
            'period_kind': period_kind,
            'period_start': Periods.start_for(period_kind),
            'scope_id': scope_id,
        }
        obj, created = UsageCounter.objects.get_or_create(
            **lookup, defaults={'count': amount},
        )
        if not created:
            UsageCounter.objects.filter(pk=obj.pk).update(
                count=F('count') + amount,
            )

    @staticmethod
    def _subject_lookup(subject: BillingSubject) -> dict:
        return {'organization': subject.organization}
