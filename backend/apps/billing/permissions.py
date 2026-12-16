"""DRF permission classes for billing endpoints.

`IsOrgManagerWithRole` is parameterized via `required_roles` on a
subclass — `IsOrgOwnerOrBilling` is the most common variant used by
billing endpoints. View attribute `organization_url_kwarg` names the
URL path kwarg holding the org id (defaults to `org_id`).
"""

from __future__ import annotations

from rest_framework.exceptions import NotFound
from rest_framework.permissions import BasePermission


class IsOrgManagerWithRole(BasePermission):
    required_roles: list[str] = []

    def has_permission(self, request, view) -> bool:
        if not request.user or not request.user.is_authenticated:
            return False
        org_id = view.kwargs.get(
            getattr(view, 'organization_url_kwarg', 'org_id'),
        )
        if org_id is None:
            return False
        # Lazy import — organizations app depends on users; we depend
        # on organizations. Avoid module-load circularity.
        from apps.organizations.models import OrganizationManager
        return OrganizationManager.objects.filter(
            organization_id=org_id,
            user=request.user,
            status='active',
            role__in=self.required_roles,
        ).exists()


class IsOrgOwnerOrBilling(IsOrgManagerWithRole):
    """Full billing-surface access. Admin is bundled with Owner
    everywhere else, so it also carries billing rights alongside the
    dedicated Billing role."""

    required_roles = ['owner', 'admin', 'billing']


class IsOrgManagerAnyRole(IsOrgManagerWithRole):
    required_roles = ['owner', 'admin', 'instructor', 'billing']


class SellsSomething(BasePermission):
    """Hides a buying endpoint on a usage deployment, where nothing is for
    sale: it answers 404, as if it were not there."""

    def has_permission(self, request, view) -> bool:
        from apps.billing.mode import is_usage_mode

        if is_usage_mode():
            raise NotFound
        return True
