from datetime import datetime

from django.utils import timezone

from apps.billing.enums import PeriodKind


class Periods:
    @staticmethod
    def start_for(period_kind: str) -> datetime:
        if period_kind == PeriodKind.LIFETIME:
            return timezone.make_aware(datetime(1970, 1, 1))
        now = timezone.now()
        if period_kind == PeriodKind.MONTH:
            return now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        return now.replace(hour=0, minute=0, second=0, microsecond=0)
