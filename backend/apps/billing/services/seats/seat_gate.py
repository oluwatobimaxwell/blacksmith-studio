"""`SeatGate`: room on a workspace's plan for one more. Each gate raises when there is none."""

from __future__ import annotations

from apps.billing.defaults import SEAT_METRICS
from apps.billing.seat_counters import SeatCounters
from apps.billing.services.quota.quota_service import QuotaService
from apps.billing.services.seats.seat_usage import SeatUsage
from apps.billing.services.subjects.billing_subject_service import BillingSubjectService
from apps.billing.services.subscriptions.workspace_standing import WorkspaceStanding

__all__ = ['SeatGate']


class SeatGate:
    def require_room_to_invite(self, organization) -> None:
        """A new person invited. One that takes no seat still needs a
        workspace with a plan."""
        if SeatCounters.for_kind(organization.kind).invite_takes_one:
            self.require_room(organization)
        else:
            self.require_plan(organization)

    def require_room_to_renew(self, enrollment) -> None:
        """An invite sent again. One still standing keeps its place; one
        that lapsed gave it back, so it takes one again, as a new invite
        would."""
        organization = enrollment.organization
        if enrollment.invite_lapsed and SeatCounters.for_kind(organization.kind).renewal_takes_one(enrollment):
            self.require_room(organization)
        else:
            self.require_plan(organization)

    def require_plan(self, organization) -> None:
        """Refuse a workspace with no plan, or one that lapsed, for that
        reason ("choose a plan", "your trial has ended"), not as a cap of
        nought seats. For anything that brings people in without taking a
        seat, such as an invite resent."""
        subject = BillingSubjectService().for_organization(organization)
        if subject.has_subscription:
            WorkspaceStanding(subject).require()

    def require_room(self, organization) -> None:
        self.require_plan(organization)
        subject = BillingSubjectService().for_organization(organization)
        if not subject.has_subscription:
            return
        usage = SeatUsage()
        QuotaService().require_under(
            subject, SEAT_METRICS[organization.kind], usage.included(organization), lambda: usage.taken(organization),
        )
