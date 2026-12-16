"""`GET /api/organizations/<org_id>/capabilities/` — what the caller
can do on this organisation.

Returns the full org-capability payload for the current user, the
plan's features (`plan.*`) included:

    {
      "capabilities": {
        "can_manage_members":       {"state": true,  "reason": ""},
        "can_manage_team_projects": {"state": false, "reason": "..."},
        ...
      }
    }

Any authenticated user can call this — the response describes their
own permissions, so a non-manager just gets every capability denied
with the appropriate reason. Kept authenticated-only so we don't
leak who manages what to anonymous callers.
"""

from __future__ import annotations

from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from utils.capabilities import Capabilities
from utils.capabilities.org import OrgCapability
from utils.capabilities.plan import PlanCapability

from apps.organizations.models import Organization
from apps.organizations.serializers import OrganizationCapabilitiesSerializer


def _org_capability_slugs() -> list[str]:
    """Every registered capability scoped to an organization: the
    caller's role on it (`OrgCapability`) and what its plan includes
    (`PlanCapability`). Project-scoped slugs stay out, so this endpoint
    stays a clean answer to "what can this user do on this org?"."""
    return [
        slug for slug, cls in Capabilities.registered().items()
        if issubclass(cls, (OrgCapability, PlanCapability))
    ]


class OrganizationCapabilitiesView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(responses=OrganizationCapabilitiesSerializer)
    def get(self, request, org_id):
        # 404 on archived orgs so the FE's `useOrgCapabilities` starts
        # returning nothing for them, which in turn hides the org from
        # every capability-gated surface.
        organization = get_object_or_404(
            Organization.objects.active(), pk=org_id,
        )
        results = Capabilities(request).subset(
            _org_capability_slugs(), organization=organization,
        )
        payload = {
            'capabilities': {
                slug: result.to_dict() for slug, result in results.items()
            },
        }
        return Response(payload)
