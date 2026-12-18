"""`OrganizationService` — workspace lifecycle facade.

Mutations are `@transaction.atomic`, the service is the only place
that knows how to assemble an `Organization` row with its initial
`OrganizationManager` row + trial `Subscription` + empty `CreditWallet`.
"""

from __future__ import annotations

from django.db import transaction
from django.utils import timezone
from utils.unique_slug import unique_slug

from apps.organizations.enums import ManagerRole, ManagerStatus, OrganizationKind
from apps.organizations.models import Organization, OrganizationManager
from apps.organizations.services.default_organization_service import DefaultOrganizationService
from utils.refusal import Refusal


class CannotArchiveDefaultOrganization(Refusal):
    """Refusing to archive a user's auto-created default workspace —
    every user needs a home workspace to land in."""


class OrganizationService:
    def create_academy(self, *, name: str, owner, billing_email: str) -> Organization:
        """A school workspace; see `create_workspace`."""
        return self.create_workspace(name=name, owner=owner, billing_email=billing_email, kind=OrganizationKind.SCHOOL)

    @transaction.atomic
    def create_workspace(
        self,
        *,
        owner,
        kind: str,
        name: str = '',
        billing_email: str = '',
    ) -> Organization:
        """Create a workspace + its founding Owner manager + its trial
        subscription (or none, if the owner had this kind's trial) in one
        transaction.

        A personal workspace defaults its name and billing email from the
        owner and takes the `workspace-<owner pk>` slug when it's free.
        Otherwise the slug is derived from `name`, with a numeric suffix
        to avoid collisions. The Owner manager is created active with
        `accepted_at=now` — the founder doesn't go through an invite flow
        on their own workspace.
        """
        if kind == OrganizationKind.PERSONAL:
            name = name or DefaultOrganizationService.name_for(owner)
            billing_email = billing_email or owner.email or ''
        org = Organization.objects.create(
            name=name,
            slug=self._slug_for(name, owner=owner, kind=kind),
            kind=kind,
            billing_email=billing_email,
            created_by=owner,
        )
        OrganizationManager.objects.create(
            organization=org,
            user=owner,
            role=ManagerRole.OWNER,
            status=ManagerStatus.ACTIVE,
            accepted_at=timezone.now(),
        )
        if kind == OrganizationKind.TEAM:
            # Everyone in a team is a member, its owner too, so they can be put on its projects.
            from apps.organizations.services.team_roles import TeamRoles

            TeamRoles().enrol(org, owner)
        # The apps that ship with Studio, in a workspace that has the studio.
        from apps.studio_apps.services import BuiltInInstallations

        BuiltInInstallations().install(org)

        # Welcome credits are a one-time grant — only a user's FIRST
        # workspace gets them; a later one starts at a 0 balance. `org`'s
        # own Owner row was just created above, hence the exclude.
        is_first_workspace = not OrganizationManager.objects.filter(
            user=owner, status=ManagerStatus.ACTIVE,
        ).exclude(organization=org).exists()

        # Lazy import — billing depends on organizations indirectly via
        # the subject-service side; top-level import would circle.
        from apps.billing.services import (
            BillingSubjectService, SubscriptionProvisioner,
        )
        SubscriptionProvisioner().ensure_subscription_shell(
            BillingSubjectService().for_organization(org),
            welcome_credits=is_first_workspace,
        )
        return org

    def create_listed(self, *, name: str, by) -> Organization:
        """A hiring workspace for a company whose jobs staff list here: `by` is the staff member listing it. It has
        no members and no subscription, so nobody can join it and nothing bills it."""
        return Organization.objects.create(
            name=name, slug=self._unique_slug_for(name), kind=OrganizationKind.HIRING, is_listed=True, created_by=by,
        )

    @transaction.atomic
    def archive(self, organization: Organization) -> Organization:
        """Soft-archive — idempotent. Hides the academy from the picker
        and admin views while keeping rows in place for audit. The
        downstream Stripe subscription is left alone so the customer
        can still receive open invoices; support can fully cancel
        from the provider portal if asked.

        Refuses on a user's auto-created default workspace — everyone
        needs a home workspace, so those can't be archived."""
        if DefaultOrganizationService.is_default(organization):
            raise CannotArchiveDefaultOrganization(
                "Your personal workspace can't be archived.",
            )
        if organization.archived_at is None:
            organization.archived_at = timezone.now()
            organization.save(update_fields=['archived_at', 'updated_at'])
        return organization

    @transaction.atomic
    def close(self, organization: Organization) -> Organization:
        """Archive a workspace whose only owner is leaving the platform, their default one too. Unlike `archive`,
        nobody is left to need it as a home."""
        if organization.archived_at is None:
            organization.archived_at = timezone.now()
            organization.save(update_fields=['archived_at', 'updated_at'])
        return organization

    @transaction.atomic
    def unarchive(self, organization: Organization) -> Organization:
        """Clears the archive timestamp. No FE entry point today —
        exists for support tooling and tests."""
        if organization.archived_at is not None:
            organization.archived_at = None
            organization.save(update_fields=['archived_at', 'updated_at'])
        return organization

    @classmethod
    def _slug_for(cls, name: str, *, owner, kind: str) -> str:
        personal = f'workspace-{owner.pk}'
        if kind == OrganizationKind.PERSONAL and not Organization.objects.filter(slug=personal).exists():
            return personal
        return cls._unique_slug_for(name)

    @staticmethod
    def _unique_slug_for(name: str) -> str:
        """Slugify the name; append `-2`, `-3`, … until unique. Falls
        back to `'academy'` if the slugified form is empty (e.g. the
        name was non-Latin and slugify stripped everything)."""
        return unique_slug(
            name, is_taken=lambda slug: Organization.objects.filter(slug=slug).exists(), fallback='academy',
        )
