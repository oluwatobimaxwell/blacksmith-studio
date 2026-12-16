"""`MemberActivityService` — the org's members as a queryset the
database can page, filter and count.

Every figure the dashboard prints comes from the database. The
roster is a queryset with each member's window annotated onto it, so
a page is a page, `count` is the whole roster, and the counts behind
the filters are aggregates — none of it depends on how many rows a
caller happened to fetch. An organisation with four members and one
with four thousand cost the same.

`last_active_at` is a column on the enrollment, stamped where the
work happens — see `MemberActivityStamp` for what counts. It used to
be read here as the member's most recent AI call, on the theory that
talking to an agent is the step under everything else. It is not:
someone can push commits, answer a review and close their ticket
without an agent hearing a word, while anyone holding an open ticket
was summarised nightly by the EM — a call billed to them, which made
a week of silence look like work.

A column rather than a derivation, because the roster orders, filters
and pages on it. Six correlated subqueries per row would answer the
same question and would be the thing an organisation outgrows.

The roster is the org's *members*. Whoever manages the place is a
different list on a different page: an owner, a billing contact or
an instructor is not somebody whose week this is measuring, and
counting them answers "how many are working" against people who were
never here to write anything. Somebody who holds a manager role is
left out even when they are also enrolled. A team workspace is the
exception: there a role sits on top of a membership (see `TeamRoles`),
so its owner and admins are members like everyone else.
"""

from __future__ import annotations

from datetime import timedelta

from django.db.models import (
    Case,
    CharField,
    Count,
    F,
    IntegerField,
    OuterRef,
    Q,
    QuerySet,
    Subquery,
    Sum,
    Value,
    When,
)
from django.db.models.functions import Coalesce
from django.utils import timezone

from apps.organizations.enums import EnrollmentStatus, OrganizationKind
from apps.organizations.models import Enrollment, OrganizationManager

__all__ = ['MemberActivityService', 'MemberState']

#: Nobody has heard from them in this long, so somebody should ask.
QUIET_AFTER_DAYS = 4


class MemberState:
    """What a row is, worked out in SQL so the filter, the counts and
    the rows can never disagree about it."""

    INVITED = 'invited'
    NEVER = 'never'
    QUIET = 'quiet'
    WORKING = 'working'

    #: The states that want somebody's attention.
    ATTENTION = (INVITED, NEVER, QUIET)


class MemberActivityService:
    """The roster, as a queryset."""

    def roster(self, *, org_id, days: int = 7, state: str = 'all', with_spend: bool = True) -> QuerySet:
        """Members of `org_id`, newest problem first, with the window's
        spend annotated on unless `with_spend` is off. `state` narrows
        it to a slice the segmented control names: `attention`,
        `working`, or `all`."""
        queryset = self._base(org_id)
        if with_spend:
            queryset = self._with_window(queryset, org_id=org_id, days=days)
        queryset = self._with_state(queryset)
        return self._ordered(self._filtered(queryset, state))

    def members(self, org_id) -> QuerySet:
        """Who counts as a member of this organisation: everybody
        enrolled, minus whoever manages the place. The roster, the
        counts and the strength board all start here, so they cannot
        disagree about who is being measured."""
        return self._base(org_id)

    def member_user_ids(self, org_id) -> QuerySet:
        """Who counts as a member here, as a subquery — so anything
        aggregating over them stays one statement instead of a list
        that grows with the organisation."""
        return self._base(org_id).exclude(user_id__isnull=True).values('user_id')

    @staticmethod
    def usage_in_org(org_id) -> QuerySet:
        """Every AI call billed to this organisation, whether it was
        charged to the org directly or through one of its projects."""
        from apps.ai.models import LLMUsage

        return LLMUsage.objects.filter(
            Q(organization_id=org_id) | Q(project__organization_id=org_id),
        )

    # ── the rows ─────────────────────────────────────────────────────

    def _base(self, org_id) -> QuerySet:
        return (
            Enrollment.objects
            .filter(organization_id=org_id)
            .exclude(status=EnrollmentStatus.REMOVED)
            .exclude(user_id__in=self._manager_ids(org_id))
            .select_related('user')
        )

    @staticmethod
    def _manager_ids(org_id) -> QuerySet:
        """Whoever runs the organisation, left to their own page; none
        in a team workspace, where every role is also a member. A
        subquery rather than a set, so the exclusion happens in the
        same statement as everything else."""
        return (
            OrganizationManager.objects
            .filter(organization_id=org_id, user_id__isnull=False)
            .exclude(organization__kind=OrganizationKind.TEAM)
            .exclude(status=EnrollmentStatus.REMOVED)
            .values('user_id')
        )

    # ── the window ───────────────────────────────────────────────────

    @classmethod
    def _with_window(cls, queryset: QuerySet, *, org_id, days: int) -> QuerySet:
        """Calls and credits over the window, and the same over the
        window before it. When they were last seen is on the row
        already."""
        now = timezone.now()
        since = now - timedelta(days=days)
        earlier = since - timedelta(days=days)

        return queryset.annotate(
            calls=Coalesce(
                cls._usage_value(org_id, Count('id'), since=since, until=now),
                0,
            ),
            credits=Coalesce(
                cls._usage_value(
                    org_id, Sum('credits_charged'), since=since, until=now,
                ),
                0,
            ),
            previous_calls=Coalesce(
                cls._usage_value(
                    org_id, Count('id'), since=earlier, until=since,
                ),
                0,
            ),
            previous_credits=Coalesce(
                cls._usage_value(
                    org_id, Sum('credits_charged'), since=earlier, until=since,
                ),
                0,
            ),
        )

    @classmethod
    def _usage_value(cls, org_id, aggregate, *, since=None, until=None) -> Subquery:
        """One aggregate of this member's AI usage in this org, as a
        correlated subquery — so it is computed per row by the
        database rather than per user by us."""
        rows = cls.usage_in_org(org_id).filter(user_id=OuterRef('user_id'))
        if since is not None:
            rows = rows.filter(created_at__gte=since, created_at__lt=until)
        return Subquery(
            rows.values('user_id').annotate(value=aggregate).values('value')[:1]
        )

    # ── what each row is ─────────────────────────────────────────────

    @staticmethod
    def _with_state(queryset: QuerySet) -> QuerySet:
        quiet_before = timezone.now() - timedelta(days=QUIET_AFTER_DAYS)
        return queryset.annotate(
            state=Case(
                When(
                    status=EnrollmentStatus.INVITED,
                    then=Value(MemberState.INVITED),
                ),
                When(last_active_at__isnull=True, then=Value(MemberState.NEVER)),
                When(
                    last_active_at__lt=quiet_before,
                    then=Value(MemberState.QUIET),
                ),
                default=Value(MemberState.WORKING),
                output_field=CharField(),
            ),
        )

    @staticmethod
    def _filtered(queryset: QuerySet, state: str) -> QuerySet:
        if state == 'attention':
            return queryset.filter(state__in=MemberState.ATTENTION)
        if state == MemberState.WORKING:
            return queryset.filter(state=MemberState.WORKING)
        return queryset

    @staticmethod
    def _ordered(queryset: QuerySet) -> QuerySet:
        """Whoever needs looking at first: an invite nobody accepted,
        then somebody who never started, then the longest quiet. `id`
        last, because a page boundary in an unstable order drops rows
        and repeats others."""
        return queryset.annotate(
            attention_rank=Case(
                When(state=MemberState.INVITED, then=Value(0)),
                When(state=MemberState.NEVER, then=Value(1)),
                When(state=MemberState.QUIET, then=Value(2)),
                default=Value(3),
                output_field=IntegerField(),
            ),
        ).order_by(
            'attention_rank',
            F('last_active_at').asc(nulls_first=True),
            F('invited_at').asc(nulls_last=True),
            'id',
        )
