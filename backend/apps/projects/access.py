"""`ProjectAccess` — the one place that answers "which projects can
this user touch?".

Access means an active `ProjectMembership` (the project's owner holds
one too), or running the team workspace the project is in: a team's
owner and admins reach every project of it without being put on each,
so they can manage the projects they are allowed to manage. Every
view/service that scopes by project should come through here rather
than re-deriving the join.
"""

from __future__ import annotations

from typing import TYPE_CHECKING

from django.db.models import Q

from utils.choice_label import choice_label

from apps.projects.models import Project

if TYPE_CHECKING:
    from apps.users.models import CustomUser


class ProjectAccess:
    @classmethod
    def member_q(cls, user: 'CustomUser', prefix: str = 'project') -> Q:
        """Q filtering any queryset to rows whose project `user` can
        reach (`projects_for`). `prefix` is the ORM path to the project
        FK (e.g. `'sprint__project'` from a Task queryset). A subquery,
        so a row is never repeated for the ways it is reached."""
        return Q(**{f'{prefix}__in': cls.projects_for(user)})

    @staticmethod
    def projects_for(user: 'CustomUser'):
        """Every project `user` can reach: one they are an active member
        of, or any in a team workspace they own or are an admin of. Every read path that
        surfaces projects to end users chains off this. Archived orgs
        drop off — support tooling that needs to reach into archived
        state does its own query."""
        from apps.organizations.enums import ManagerRole, ManagerStatus, OrganizationKind
        from apps.organizations.models import OrganizationManager

        from apps.projects.models import ProjectMembership

        joined = ProjectMembership.objects.active().filter(user=user).values('project_id')
        run_teams = OrganizationManager.objects.filter(
            user=user, role__in=(ManagerRole.OWNER, ManagerRole.ADMIN), status=ManagerStatus.ACTIVE,
            organization__kind=OrganizationKind.TEAM,
        ).values('organization_id')
        return Project.objects.filter(
            Q(pk__in=joined) | Q(organization_id__in=run_teams),
            organization__archived_at__isnull=True,
        )

    @classmethod
    def get_project(cls, user: 'CustomUser', project_id: str) -> Project:
        """Fetch a single project the user is an active member of.
        Raises `Project.DoesNotExist` — callers wrap in their own
        domain error."""
        return cls.projects_for(user).get(pk=project_id)

    @classmethod
    def require_project(cls, user: 'CustomUser', project_id) -> Project:
        """The project, or a 404 the API can return as-is.

        `get_project` raises `Project.DoesNotExist` and leaves every
        caller to translate it, which is why the same three lines had
        been rewritten in half a dozen views with three different
        failure modes between them. A missing project and one the
        caller cannot see answer alike on purpose: which of the two it
        is, is not theirs to learn.
        """
        from rest_framework.exceptions import NotFound

        project = cls.projects_for(user).filter(pk=project_id).first()
        if project is None:
            raise NotFound('No such project, or you are not a member.')
        return project

    @classmethod
    def can_manage_project(
        cls, user: 'CustomUser', project: Project,
    ) -> bool:
        """Bool sugar over the `can_manage_project` capability —
        project owner OR org owner / admin of `project.organization`.
        Prefer this over checking role membership directly so the
        answer stays in sync with the capability registry (FE reads
        the same slug to render / hide buttons)."""
        return cls._capability(user, 'can_manage_project', project).state

    @classmethod
    def can_manage_sprints(cls, user: 'CustomUser', project: Project) -> bool:
        """Whether `user` may plan and change `project`'s sprints."""
        return cls._capability(user, 'can_manage_sprints', project).state

    @classmethod
    def has_other_viewers(cls, project: Project, *, exclude_user_id) -> bool:
        """Whether anyone besides `exclude_user_id` may read this
        project's member insight.

        The set is whoever `can_view_project` admits — the project
        owner, plus active org owners / admins / instructors — so this
        cannot drift from the capability that actually enforces the
        read. Retyping the role list here is how the banner promising
        "your instructors can read this" ends up disagreeing with who
        can, in either direction.
        """
        from apps.organizations.enums import ManagerStatus
        from apps.organizations.models import OrganizationManager
        from utils.capabilities.project import CanViewProject

        if project.user_id and project.user_id != exclude_user_id:
            return True
        managers = OrganizationManager.objects.filter(
            organization_id=project.organization_id,
            status=ManagerStatus.ACTIVE,
            role__in=CanViewProject.ALLOWED_ORG_ROLES,
        )
        if exclude_user_id:
            managers = managers.exclude(user_id=exclude_user_id)
        return managers.exists()

    @classmethod
    def require_can_manage_project(
        cls,
        user: 'CustomUser',
        project: Project,
        *,
        message: str | None = None,
    ) -> None:
        """Raise `PermissionDenied` unless the caller can manage
        `project`. The single home for project lifecycle / config /
        member-management gating; delegates to the
        `can_manage_project` capability so the allowlist stays in one
        place. `message` overrides the capability's default denial
        reason when supplied (rare — the capability's own copy is
        usually the right thing to surface)."""
        cls._require(user, 'can_manage_project', project, message=message)

    @classmethod
    def require_can_manage_project_members(cls, user: 'CustomUser', project: Project) -> None:
        """Raise `PermissionDenied` unless `user` may add and remove the
        people on `project`."""
        cls._require(user, 'can_manage_project_members', project)

    @classmethod
    def require_can_manage_sprints(cls, user: 'CustomUser', project: Project) -> None:
        """Raise `PermissionDenied` unless `user` may plan and change
        `project`'s sprints."""
        cls._require(user, 'can_manage_sprints', project)

    @staticmethod
    def _capability(user: 'CustomUser', slug: str, project: Project):
        from types import SimpleNamespace

        from utils.capabilities import Capabilities

        return Capabilities(SimpleNamespace(user=user)).check(slug, project=project)

    @classmethod
    def _require(cls, user: 'CustomUser', slug: str, project: Project, *, message: str | None = None) -> None:
        from rest_framework.exceptions import PermissionDenied

        result = cls._capability(user, slug, project)
        if not result.state:
            raise PermissionDenied(message or result.reason)

    @staticmethod
    def membership_for(user: 'CustomUser', project: Project):
        """The user's active membership on `project`, or None. Prompt
        surfaces read the member's own archetype/focus off this,
        falling back to the project-level fields when unset."""
        return project.memberships.filter(
            user=user, removed_at__isnull=True,
        ).first()

    @classmethod
    def training_identity(
        cls, user: 'CustomUser', project: Project,
    ) -> tuple[str, str]:
        """(archetype, specialization) for this user on this project —
        membership values when set, project defaults otherwise."""
        return cls.training_identity_of(
            cls.membership_for(user, project), project,
        )

    @staticmethod
    def training_identity_of(membership, project: Project) -> tuple[str, str]:
        """Same rule, for a caller that already holds the membership.

        Exists so a loop over someone's memberships doesn't re-query one
        row at a time — `training_identity` costs a query per call, which
        is invisible until a caller has several.
        """
        if membership is None:
            return project.archetype, project.specialization
        return (
            membership.archetype or project.archetype,
            membership.specialization or project.specialization,
        )

    @classmethod
    def training_level(cls, user: 'CustomUser', project: Project) -> int:
        """The level this user is training at on this project.

        The sibling of `training_identity`, and kept beside it for the
        same reason: `ProjectMembership.level` is the value
        `MembershipLevelService` recomputes as someone advances, while
        `Project.level` is a calibration reference stamped at the owner's
        acceptance and never moved. Reading the project's would freeze an
        apprentice's band at whatever it was on day one.
        """
        return cls.training_level_of(
            cls.membership_for(user, project), project,
        )

    @staticmethod
    def training_level_of(membership, project: Project) -> int:
        """Same rule, for a caller that already holds the membership."""
        if membership is None:
            return project.level
        return membership.level

    @classmethod
    def training_identity_display(
        cls, user: 'CustomUser', project: Project,
    ) -> tuple[str, str]:
        """Human labels for `training_identity` — the acting user's own
        archetype/focus (member values when set, else the project
        fallback), ready to drop into prompt copy."""
        from apps.projects.models import Archetype, Specialization

        archetype, specialization = cls.training_identity(user, project)
        return (
            choice_label(Archetype, archetype),
            choice_label(Specialization, specialization),
        )

