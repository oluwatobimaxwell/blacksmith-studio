"""`MemberSummaryService` — the roster in numbers, without the roster.

Every count the overview prints: how many members there are, how many
of them worked in the window, how many want somebody, and what the
whole roster asked of an agent — over this window and the one before
it, so a figure can be compared with something.

All of it is aggregated by the database over the same queryset the
list pages, so the tiles and the list can never disagree, and the
cost does not move when the organisation grows.
"""

from __future__ import annotations

from datetime import timedelta

from django.db.models import Count, Q, Sum
from django.db.models.functions import Coalesce
from django.utils import timezone

from apps.organizations.services.member_activity_service import MemberActivityService, MemberState

__all__ = ['MemberSummary', 'MemberSummaryService']


class MemberSummary(dict):
    """A plain mapping — the serializer names the fields."""


class MemberSummaryService:
    def summarize(self, *, org_id, days: int = 7) -> MemberSummary:
        service = MemberActivityService()
        roster = service.roster(org_id=org_id, days=days)

        summary = roster.aggregate(
            members=Count('id'),
            working=Count('id', filter=Q(state=MemberState.WORKING)),
            attention=Count('id', filter=Q(state__in=MemberState.ATTENTION)),
            invited=Count('id', filter=Q(state=MemberState.INVITED)),
            never_started=Count('id', filter=Q(state=MemberState.NEVER)),
            quiet=Count('id', filter=Q(state=MemberState.QUIET)),
        )
        # How many of them worked in the window before this one, which
        # is the comparison the "working" tile makes.
        summary['previously_working'] = roster.filter(
            previous_calls__gt=0,
        ).count()
        summary.update(self._usage(service, org_id=org_id, days=days))
        summary['days'] = days
        return MemberSummary(summary)

    @staticmethod
    def _usage(service: MemberActivityService, *, org_id, days: int) -> dict:
        """What the members asked of an agent over the window and the
        one before it. Aggregated straight over the usage table for
        whoever is a member — the roster is a subquery inside it, not
        a list of ids we fetched first."""
        now = timezone.now()
        since = now - timedelta(days=days)
        earlier = since - timedelta(days=days)

        usage = service.usage_in_org(org_id).filter(
            user_id__in=service.member_user_ids(org_id),
        )
        window = usage.filter(
            created_at__gte=since, created_at__lt=now,
        ).aggregate(
            calls=Count('id'),
            credits=Coalesce(Sum('credits_charged'), 0),
        )
        before = usage.filter(
            created_at__gte=earlier, created_at__lt=since,
        ).aggregate(
            calls=Count('id'),
            credits=Coalesce(Sum('credits_charged'), 0),
        )
        return {
            'calls': window['calls'],
            'credits': window['credits'],
            'previous_calls': before['calls'],
            'previous_credits': before['credits'],
        }
