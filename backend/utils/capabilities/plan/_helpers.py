"""Internal helpers shared by every plan capability.

The per-request cache keys standing by organisation, so a page that asks
ten times reads the workspace's subscription once.
"""

from __future__ import annotations

from typing import Any


def workspace_in(scope: dict[str, Any]) -> Any | None:
    """The workspace whose plan answers: `organization`, or the one a
    `project` lives in."""
    organization = scope.get('organization')
    if organization is not None:
        return organization
    project = scope.get('project')
    return getattr(project, 'organization', None)


def belongs_to(user: Any, organization: Any, cache: dict[tuple, Any] | None) -> bool:
    """Whether the caller manages the workspace or holds a seat in it.
    Nobody else is told what its plan includes."""
    from apps.organizations.enums import EnrollmentStatus
    from apps.organizations.models import Enrollment

    from utils.capabilities.org._helpers import active_manager

    key = ('belongs', user.pk, organization.pk)
    if cache is not None and key in cache:
        return cache[key]
    belongs = active_manager(user, organization, cache) is not None or Enrollment.objects.filter(
        organization=organization, user=user, status=EnrollmentStatus.ACTIVE,
    ).exists()
    if cache is not None:
        cache[key] = belongs
    return belongs


def standing_refusal(organization: Any, cache: dict[tuple, Any] | None) -> Exception | None:
    """Why the workspace may use nothing new right now: a trial that ended,
    a payment long overdue. None in good standing, or with no plan."""
    from apps.billing.services import BillingSubjectService, WorkspaceStanding

    key = ('standing', organization.pk)
    if cache is not None and key in cache:
        return cache[key]
    subject = BillingSubjectService().for_organization(organization)
    refusal = WorkspaceStanding(subject).refusal if subject.has_subscription else None
    if cache is not None:
        cache[key] = refusal
    return refusal
