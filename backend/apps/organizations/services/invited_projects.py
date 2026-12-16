"""`InvitedProjects` — the projects a standing workspace invite puts its invitee on when they accept it."""

from __future__ import annotations

import logging

from apps.organizations.enums import EnrollmentStatus
from apps.organizations.exceptions import InviteNotPending
from apps.organizations.models import Enrollment, InvitedProject

logger = logging.getLogger(__name__)


class InvitedProjects:
    """One owner for an invite's projects: adding one, taking one away, and putting the accepter on them all."""

    def of(self, enrollment: Enrollment) -> list[InvitedProject]:
        return list(enrollment.invited_projects.select_related('project'))

    def add(self, enrollment: Enrollment, project) -> InvitedProject:
        """Has the invite put them on `project` too; asked again, nothing changes."""
        self._require_pending(enrollment)
        seat, _ = InvitedProject.objects.get_or_create(enrollment=enrollment, project=project)
        return seat

    def remove(self, enrollment: Enrollment, project_id) -> None:
        self._require_pending(enrollment)
        InvitedProject.objects.filter(enrollment=enrollment, project_id=project_id).delete()

    def seat(self, projects, user) -> None:
        """Puts the accepter on each project, once the enrollment is active. Already on one is fine; any other
        refusal is logged rather than raised, so a project that went away or filled up never fails the accept."""
        from apps.billing.exceptions import BILLING_REFUSALS
        from apps.projects.services import ProjectMembershipService
        from apps.projects.services.project_membership_service import AlreadyMember, MembershipError

        for project in projects:
            try:
                ProjectMembershipService().assign(project=project, user=user)
            except AlreadyMember:
                pass
            except (MembershipError, *BILLING_REFUSALS):
                logger.warning('enrollment accept: could not seat user=%s on project=%s', user.pk, project.pk, exc_info=True)

    @staticmethod
    def _require_pending(enrollment: Enrollment) -> None:
        if enrollment.status != EnrollmentStatus.INVITED:
            raise InviteNotPending('They have joined the workspace already; add them to the project directly.')
