"""Shared test factories for the organizations app — seed users,
academies, managers and enrollments without retyping
boilerplate."""

from __future__ import annotations

from django.utils import timezone

from apps.users.models import CustomUser
from config.test_runner import no_signup_workspace

from apps.organizations.enums import EnrollmentStatus, ManagerRole, ManagerStatus, OrganizationKind
from apps.organizations.models import (
    Enrollment,
    Organization,
    OrganizationManager,
)
from apps.organizations.services import OrganizationService


def make_user(email: str = 'owner@example.com', first_name: str = 'Owner') -> CustomUser:
    return CustomUser.objects.create_user(
        email=email, password='hunter22', first_name=first_name,
    )


def make_academy(
    *,
    owner: CustomUser | None = None,
    name: str = 'Lagos Code Bootcamp',
    slug: str = 'lagos-code',
    billing_email: str = 'billing@lagoscode.example',
    kind: str = OrganizationKind.SCHOOL,
) -> Organization:
    owner = owner or make_user()
    org = Organization.objects.create(
        name=name, slug=slug, kind=kind,
        billing_email=billing_email, created_by=owner,
    )
    OrganizationManager.objects.create(
        organization=org, user=owner,
        role=ManagerRole.OWNER, status=ManagerStatus.ACTIVE,
        accepted_at=timezone.now(),
    )
    return org


def make_manager(
    org: Organization,
    *,
    user: CustomUser | None = None,
    invited_email: str = '',
    role: str = ManagerRole.ADMIN,
    status: str = ManagerStatus.ACTIVE,
) -> OrganizationManager:
    return OrganizationManager.objects.create(
        organization=org, user=user, invited_email=invited_email,
        role=role, status=status,
        accepted_at=timezone.now() if status == ManagerStatus.ACTIVE else None,
    )


def make_enrollment(
    org: Organization,
    *,
    user: CustomUser | None = None,
    invited_email: str = '',
    status: str = EnrollmentStatus.ACTIVE,
) -> Enrollment:
    return Enrollment.objects.create(
        organization=org, user=user, invited_email=invited_email,
        status=status,
        accepted_at=timezone.now() if status == EnrollmentStatus.ACTIVE else None,
    )


def make_invite(org: Organization, email: str) -> Enrollment:
    return make_enrollment(org, invited_email=email, status=EnrollmentStatus.INVITED)


def make_workspace(kind: str = OrganizationKind.SCHOOL, *, owner=None, name: str = 'Forge Academy'):
    """A workspace ready to use: a personal one on its trial, a team on
    credits with no plan, any other on its kind's first plan, since only a
    personal workspace trials. Its owner has no other workspace."""
    from apps.billing.mode import is_credit_kind

    if owner is None:
        with no_signup_workspace():
            owner = make_user(email=f'owner-{kind}@forge.dev')
    workspace = OrganizationService().create_workspace(owner=owner, kind=kind, name=name, billing_email=owner.email)
    if kind == OrganizationKind.PERSONAL or is_credit_kind(kind):
        return workspace
    return on_plan(workspace, first_plan_for(kind))


def first_plan_for(kind: str) -> str:
    """The slug of the cheapest listed paid plan for a kind of workspace."""
    from apps.billing.plans import PlanCatalog

    listed = [
        plan for plan in PlanCatalog.all().values()
        if plan.is_listed and plan.workspace_kind == kind and not plan.is_free
    ]
    return min(listed, key=lambda plan: plan.order).slug


def on_plan(workspace, slug: str):
    """The workspace subscribed to a paid plan, for a test that needs
    more seats than a trial has."""
    from apps.billing.enums import SubscriptionStatus
    from apps.billing.models import Subscription

    Subscription.objects.filter(organization=workspace).update(plan_slug=slug, status=SubscriptionStatus.ACTIVE)
    return workspace
