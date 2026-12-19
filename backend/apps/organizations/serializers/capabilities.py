"""Response shapes for the workspace capabilities endpoint."""

from __future__ import annotations

from rest_framework import serializers

from utils.capabilities import Capabilities
from utils.capabilities.org import OrgCapability
from utils.capabilities.plan import PlanCapability
from utils.capabilities.serializers import CapabilityResultSerializer


class OrgRoleCapabilityResultSerializer(CapabilityResultSerializer):
    """The decision and display text for a workspace role capability."""

    label = serializers.CharField()
    description = serializers.CharField()


ORGANIZATION_CAPABILITIES = {
    slug: capability
    for slug, capability in Capabilities.registered().items()
    if issubclass(capability, (OrgCapability, PlanCapability))
}

# A named field per slug lets the client use its generated type for lookups.
OrgCapabilitiesMapSerializer = type(
    'OrgCapabilitiesMapSerializer',
    (serializers.Serializer,),
    {
        slug: (
            OrgRoleCapabilityResultSerializer if issubclass(capability, OrgCapability) else CapabilityResultSerializer
        )(help_text=capability.description or slug)
        for slug, capability in ORGANIZATION_CAPABILITIES.items()
    },
)


class OrganizationCapabilitiesSerializer(serializers.Serializer):
    """The endpoint's top-level payload: a slug → result map."""

    capabilities = OrgCapabilitiesMapSerializer(
        help_text=("Every registered org capability's outcome for the caller on this organisation."),
    )
