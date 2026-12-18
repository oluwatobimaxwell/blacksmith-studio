"""DRF permission classes for organization endpoints.

Two flavours coexist today:

Legacy role tier — the org id is read from the URL kwarg (default
`org_id`; override via `view.organization_url_kwarg`). These stay
because no capability today models "any manager" or "top-tier
governance" cleanly; the capability layer is for `can_do_X`, not
raw membership tests:

  - IsOrgManager                  — any active manager role
  - IsOrgOwner                    — Owner or Admin (top-tier governance)

Capability-backed — delegates to the `HasCapability` bridge so the
denial reason surfaces in the 403 body and stays in sync with the
central capability registry. New endpoints should reach for one of
these first:

  - CanManageMembersPermission      — enrollment writes + member insight
  - CanManageManagersPermission     — manager invite / revoke / resend
  - CanManageTeamProjectsPermission — org projects + project members
  - CanManageOrgSettingsPermission  — org name / billing email edits
  - CanManageOrgDangerPermission    — irreversible ops (archive)
  - CanManageProgramsPermission     — cohorts and work trials
"""

from __future__ import annotations

from rest_framework.permissions import BasePermission

from utils.capabilities import HasCapability

from apps.organizations.enums import ManagerRole, ManagerStatus


class _BaseOrgRolePermission(BasePermission):
    required_roles: list[str] = []

    def has_permission(self, request, view) -> bool:
        if not request.user or not request.user.is_authenticated:
            return False
        org_id = view.kwargs.get(
            getattr(view, 'organization_url_kwarg', 'org_id'),
        )
        if org_id is None:
            return False
        from apps.organizations.models import OrganizationManager
        return OrganizationManager.objects.filter(
            organization_id=org_id,
            user=request.user,
            status=ManagerStatus.ACTIVE,
            role__in=self.required_roles,
        ).exists()


class IsOrgManager(_BaseOrgRolePermission):
    required_roles = [
        ManagerRole.OWNER, ManagerRole.ADMIN,
        ManagerRole.INSTRUCTOR, ManagerRole.BILLING,
    ]


class IsOrgOwner(_BaseOrgRolePermission):
    """Top-tier governance — Owner + Admin. Admins carry the same
    management authority as the owner across every check; the last
    remaining owner-only fences are protected by service-layer
    invariants (e.g. `LastOwnerProtected` blocks the last owner's
    demotion) rather than by role gating."""

    required_roles = [ManagerRole.OWNER, ManagerRole.ADMIN]


class _HasOrgCapability(HasCapability):
    """Base for org-scoped capability permissions. Lifts the org id
    off the view's URL kwargs (default `org_id`, override with
    `organization_url_kwarg`), resolves the `Organization`, and hands
    it to the capability as `scope['organization']`. A missing or
    unknown id yields an empty scope so the capability denies with its
    'no organisation in scope' reason (403), matching the legacy 403
    behaviour of the role-based permissions."""

    def get_scope(self, request, view, obj):
        org_id = view.kwargs.get(
            getattr(view, 'organization_url_kwarg', 'org_id'),
        )
        if not org_id:
            return {}
        from apps.organizations.models import Organization
        organization = Organization.objects.filter(pk=org_id).first()
        return {'organization': organization} if organization else {}


class CanManageMembersPermission(_HasOrgCapability):
    """`can_manage_members` — enrollment writes and member-insight
    reads. Owner / Admin / Instructor allowed; Billing-only denied."""

    capability_slug = 'can_manage_members'


class CanManageManagersPermission(_HasOrgCapability):
    """`can_manage_managers` — invite / resend / revoke on the
    manager roster. Owner / Admin allowed."""

    capability_slug = 'can_manage_managers'


class CanManageTeamProjectsPermission(_HasOrgCapability):
    """`can_manage_team_projects` — CRUD on org projects, their
    invites, and their memberships. Owner / Admin allowed."""

    capability_slug = 'can_manage_team_projects'


class CanManageOrgSettingsPermission(_HasOrgCapability):
    """`can_manage_org_settings` — edit org name, billing email, and
    other governance-neutral fields. Owner / Admin allowed."""

    capability_slug = 'can_manage_org_settings'


class CanManageOrgDangerPermission(_HasOrgCapability):
    """`can_manage_org_danger` — irreversible operations (archive,
    transfers). Owner only."""

    capability_slug = 'can_manage_org_danger'


class CanManageJobsPermission(_HasOrgCapability):
    """`can_manage_jobs` — post jobs and run hiring for them. Owner /
    Admin / Instructor allowed; what an instructor may do to each job is
    `JobAccess`'s."""

    capability_slug = 'can_manage_jobs'


class CanManageAppsPermission(_HasOrgCapability):
    """`can_manage_apps` — install, change, suspend and remove the workspace's apps. Owner / Admin."""

    capability_slug = 'can_manage_apps'


class CanManageMachinesPermission(_HasOrgCapability):
    """`can_manage_machines` — link, rename and remove the workspace's machines. Owner / Admin."""

    capability_slug = 'can_manage_machines'


class CanManageProgramsPermission(_HasOrgCapability):
    """`can_manage_programs` — cohorts and work trials. Owner / Admin /
    Instructor allowed; an instructor sees only their own programs."""

    capability_slug = 'can_manage_programs'
