"""`MemberInsightService` — admin-scoped reads for one member.

The apprentice owns the workspace boundary: a project lives in
either their personal org (private) or a team org they've opted
into. This service only surfaces projects the member has explicitly
placed in *this* org (`project.organization == org_id`); personal-
org projects stay invisible to the admin even when the member is
enrolled.

What we validate on every read:

  - The target user belongs to this org — an active enrollee or an
    active member of a project placed in it (raises
    {@link MemberNotInOrg}).
  - The supplied `project_id` lives in this org *and* the user is on
    it — owner or active member (raises {@link ProjectNotOwnedByMember}).
"""

from __future__ import annotations

from django.db.models import BooleanField, ExpressionWrapper, F, OuterRef, Q, Subquery
from django.db.models.functions import Coalesce

from apps.projects.models import Project, ProjectMembership

from apps.organizations.enums import EnrollmentStatus
from apps.organizations.models import Enrollment
from utils.refusal import Refusal

__all__ = [
    'MemberInsightError',
    'MemberInsightService',
    'MemberNotInOrg',
    'ProjectNotOwnedByMember',
]


class MemberInsightError(Refusal):
    """Base class for member-insight failures. Subclasses map to
    specific 4xx codes at the view layer."""


class MemberNotInOrg(MemberInsightError):
    """The target user has no active enrollment or project membership
    in this organization."""


class ProjectNotOwnedByMember(MemberInsightError):
    """The supplied `project_id` is not a project owned by the
    target user. Distinct from "not found" — we use 403 rather than
    404 so the FE can branch on a stable code."""


class MemberInsightService:
    # ── public reads ─────────────────────────────────────────────────

    def list_member_projects(self, *, org_id, target_user_id) -> list[Project]:
        """Projects in this org the user is on: owned, or joined as an
        active member of a team project. Scoped to
        `project.organization == org_id`, so personal-org projects stay
        private. Each carries `member_membership_id`, their membership
        on it, so whoever manages them can take them off it,
        `member_is_owner`, whether they created it, and
        `member_joined_at`, when they joined it: a creator with no
        membership joined when they made it."""
        self._require_in_org(org_id=org_id, user_id=target_user_id)
        membership = ProjectMembership.objects.active().filter(project=OuterRef('pk'), user_id=target_user_id)
        return list(
            Project.objects
            .annotate(
                member_membership_id=Subquery(membership.values('pk')[:1]),
                member_discipline=Subquery(membership.values('discipline')[:1]),
                member_joined_at=Coalesce(Subquery(membership.values('created_at')[:1]), F('created_at')),
                member_is_owner=ExpressionWrapper(Q(user_id=target_user_id), output_field=BooleanField()),
            )
            .filter(
                Q(organization_id=org_id),
                Q(user_id=target_user_id)
                | Q(
                    memberships__user_id=target_user_id,
                    memberships__removed_at__isnull=True,
                ),
            )
            .distinct()
            .order_by('-created_at')
        )

    # ── validators ───────────────────────────────────────────────────

    def resolve_member_project(
        self, *, org_id, target_user_id, project_id,
    ) -> Project:
        """Validate (org, user, project) and return the project.
        Raises a typed exception when any gate fails. The project
        must live in this org (`project.organization == org_id`) and
        the member must be on it — either as the owner or as an active
        member (a developer on a team project isn't the owner)."""
        self._require_in_org(org_id=org_id, user_id=target_user_id)
        project = Project.objects.filter(
            pk=project_id,
            organization_id=org_id,
        ).first()
        if project is None or not self._is_on_project(
            project=project, user_id=target_user_id,
        ):
            raise ProjectNotOwnedByMember(
                'This project is not owned by or shared with the supplied '
                'member, or has not been placed in this organisation.',
            )
        return project

    @staticmethod
    def _is_on_project(*, project: Project, user_id) -> bool:
        if project.user_id == user_id:
            return True
        return ProjectMembership.objects.active().filter(
            project=project, user_id=user_id,
        ).exists()

    @staticmethod
    def _require_in_org(*, org_id, user_id) -> None:
        """A user belongs to the org if they're an active enrollee **or**
        an active member of any project placed in it — a developer on a
        team project need not carry a separate enrollment."""
        enrolled = Enrollment.objects.filter(
            organization_id=org_id,
            user_id=user_id,
            status=EnrollmentStatus.ACTIVE,
        ).exists()
        if enrolled:
            return
        on_team_project = ProjectMembership.objects.active().filter(
            user_id=user_id,
            project__organization_id=org_id,
        ).exists()
        if not on_team_project:
            raise MemberNotInOrg(
                'This user has no active enrollment or project '
                'membership in this organization.',
            )
