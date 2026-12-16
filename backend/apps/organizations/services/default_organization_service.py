"""`DefaultOrganizationService` — idempotent provision of the
user's default workspace on signup.

The post_save signal on `CustomUser` invokes this on every signup so
every user has at least one workspace to land in; callers can also
invoke `ensure_for` defensively at the start of flows that touch
`project.organization` without paying for an extra row when the
workspace already exists.

The workspace is self-owned by definition — the service seeds an
active `OrganizationManager(role=OWNER)` row alongside it so the
capability layer and every `IsOrgManager` / `HasCapability` check
treats the caller like a first-class manager of their own workspace.
"""

from __future__ import annotations

from django.db import transaction
from django.utils import timezone

from apps.users.models import CustomUser

from apps.organizations.enums import ManagerRole, ManagerStatus
from apps.organizations.models import Organization, OrganizationManager


class DefaultOrganizationService:
    @classmethod
    def find_for(cls, user: CustomUser) -> Organization | None:
        """The user's default workspace if it exists, without
        creating one. For read paths that want to name the workspace
        but must not provision a row as a side effect (usage
        attribution runs on every LLM call)."""
        if user is None or not user.pk:
            return None
        return Organization.objects.filter(created_by=user).first()

    @classmethod
    def default_for(cls, user: CustomUser) -> Organization | None:
        """The workspace a user works in by default, never creating one:
        the first they manage, else the first they hold a seat in. Who
        pays for what they do outside a project."""
        from apps.organizations.enums import EnrollmentStatus

        if user is None or not user.pk:
            return None
        managed = (
            Organization.objects.filter(
                managers__user=user, managers__status=ManagerStatus.ACTIVE, archived_at__isnull=True,
            ).order_by('managers__created_at').first()
        )
        if managed is not None:
            return managed
        return (
            Organization.objects.filter(
                enrollments__user=user, enrollments__status=EnrollmentStatus.ACTIVE, archived_at__isnull=True,
            ).order_by('enrollments__created_at').first()
        )

    @classmethod
    def require_for(cls, user: CustomUser) -> Organization:
        """`default_for`, or `WorkspaceSetupRequired` for a user who hasn't
        set one up: anything that needs a payer refuses rather than
        quietly making a workspace."""
        from apps.organizations.exceptions import WorkspaceSetupRequired

        org = cls.default_for(user)
        if org is None:
            raise WorkspaceSetupRequired()
        return org

    @classmethod
    @transaction.atomic
    def ensure_for(cls, user: CustomUser) -> Organization:
        org = cls.find_for(user)
        if org is None:
            org = Organization.objects.create(
                name=cls.name_for(user),
                slug=cls._slug_for(user),
                created_by=user,
                # Auto-created workspaces bill the user directly, so
                # mirror their own email onto the workspace's
                # `billing_email` for provider integrations.
                billing_email=user.email or '',
            )
        OrganizationManager.objects.get_or_create(
            organization=org,
            user=user,
            defaults={
                'role': ManagerRole.OWNER,
                'status': ManagerStatus.ACTIVE,
                'invited_email': user.email,
                'accepted_at': timezone.now(),
            },
        )
        return org

    @classmethod
    def is_default(cls, organization: Organization) -> bool:
        """True for a user's auto-created default workspace, identified
        by its `workspace-{owner_pk}` slug (see `_slug_for`). Every user
        needs a home workspace, so these can't be archived."""
        return organization.slug == f'workspace-{organization.created_by_id}'

    @staticmethod
    def name_for(user: CustomUser) -> str:
        first = (user.first_name or '').strip()
        if first:
            return f"{first}'s workspace"
        local = (user.email or '').split('@', 1)[0] or 'Personal'
        return f"{local}'s workspace"

    @staticmethod
    def _slug_for(user: CustomUser) -> str:
        return f'workspace-{user.pk}'
