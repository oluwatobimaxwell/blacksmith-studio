"""`DepartingWorkspaces` — what happens to someone's workspaces when their account is erased."""

from __future__ import annotations

import logging

from django.db import transaction

from apps.billing.services.subjects.billing_subject_service import BillingSubjectService
from apps.billing.services.checkout.checkout_service import CheckoutService
from apps.notifications.emails import WorkspaceClosedEmail
from apps.organizations.enums import EnrollmentStatus, ManagerRole, ManagerStatus
from apps.organizations.models import Enrollment, Organization, OrganizationManager
from apps.organizations.services.organization_service import OrganizationService
from apps.organizations.workspace import Workspace
from apps.projects.models import ProjectMembership

from apps.users.services.leaving_accounts import LeavingAccounts

__all__ = ['DepartingWorkspaces']

logger = logging.getLogger(__name__)


class DepartingWorkspaces:
    def leave_all(self, user) -> list[Organization]:
        """Close every workspace they alone own, their personal one included, telling its other people, and take
        them off every other. A workspace with another owner carries on without them. Returns the workspaces closed."""
        closed = self._owned_alone(user)
        for organization in closed:
            members = self._members_to_tell(organization, user)
            self._close(organization)
            transaction.on_commit(WorkspaceClosedEmail(
                recipients=members, workspace_name=organization.name, app_url=Workspace(organization).app_url,
            ).send)
        OrganizationManager.objects.filter(user=user).update(status=ManagerStatus.REMOVED)
        Enrollment.objects.filter(user=user).update(status=EnrollmentStatus.REMOVED)
        return closed

    @staticmethod
    def _owned_alone(user) -> list[Organization]:
        owned = Organization.objects.filter(
            managers__user=user, managers__role=ManagerRole.OWNER, managers__status=ManagerStatus.ACTIVE,
        ).distinct()
        return [
            organization for organization in owned
            if not organization.managers.filter(role=ManagerRole.OWNER, status=ManagerStatus.ACTIVE).exclude(user=user).exists()
        ]

    @staticmethod
    def _members_to_tell(organization: Organization, user) -> list[str]:
        """Everyone else who could reach it: its managers, its members and the people on its projects, but for
        anyone who is leaving too."""
        emails = {
            *OrganizationManager.objects.filter(organization=organization, status=ManagerStatus.ACTIVE, user__isnull=False)
            .exclude(user=user).values_list('user__email', flat=True),
            *Enrollment.objects.filter(organization=organization, status=EnrollmentStatus.ACTIVE, user__isnull=False)
            .exclude(user=user).values_list('user__email', flat=True),
            *ProjectMembership.objects.active().filter(project__organization=organization)
            .exclude(user=user).values_list('user__email', flat=True),
        }
        leaving = LeavingAccounts.leaving_emails(emails)
        return sorted(email for email in emails if email and email.lower() not in leaving)

    @staticmethod
    def _close(organization: Organization) -> None:
        """Stop its billing now, then archive it so nobody reaches it. A provider that will not cancel is logged
        rather than left to keep the account: support can end it from the provider's side."""
        subject = BillingSubjectService().for_organization(organization)
        subscription = getattr(organization, 'subscription', None)
        if subscription is not None and subscription.has_provider_subscription:
            try:
                CheckoutService().cancel_subscription(subject=subject, at_period_end=False)
            except Exception:  # noqa: BLE001 — erasing the account must not hang on a billing provider
                logger.exception('account deletion: could not cancel the subscription of %s', organization.slug)
        OrganizationService().close(organization)
