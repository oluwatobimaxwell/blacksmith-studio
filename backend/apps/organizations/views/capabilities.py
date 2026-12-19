"""`GET /api/organizations/<org_id>/capabilities/` — what the caller
can do on this organisation.

Returns the caller's workspace role and plan decisions. Role entries also
include display text for the Permissions screen.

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

from apps.organizations.models import Organization
from apps.organizations.serializers.capabilities import (
    ORGANIZATION_CAPABILITIES,
    OrganizationCapabilitiesSerializer,
)
from utils.capabilities import Capabilities
from utils.capabilities.org import OrgCapability


class OrganizationCapabilitiesView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(responses=OrganizationCapabilitiesSerializer)
    def get(self, request, org_id):
        # 404 on archived orgs so the FE's `useOrgCapabilities` starts
        # returning nothing for them, which in turn hides the org from
        # every capability-gated surface.
        organization = get_object_or_404(
            Organization.objects.active(),
            pk=org_id,
        )
        results = Capabilities(request).subset(
            list(ORGANIZATION_CAPABILITIES),
            organization=organization,
        )
        capabilities = {}
        for slug, result in results.items():
            entry = result.to_dict()
            capability = ORGANIZATION_CAPABILITIES[slug]
            if issubclass(capability, OrgCapability):
                entry.update(label=capability.label or slug, description=capability.description)
            capabilities[slug] = entry
        return Response({'capabilities': capabilities})
