"""Response shapes for the `/api/organizations/<id>/capabilities/`
endpoint.

The capability map is built as a Serializer with one named field per
registered slug (rather than a generic `DictField`) so drf-spectacular
emits a typed schema where each capability shows up by name — the
frontend sees `capabilities.can_manage_members` in the generated
types instead of an unnamed `prop1`. Adding a new capability to the
registry surfaces it in the schema automatically on the next
`blacksmith sync`."""

from __future__ import annotations

from rest_framework import serializers

# Importing `Capabilities` triggers `utils/capabilities/__init__.py`,
# which pulls the `org` submodule so every concrete capability
# registers itself before we build the schema below.
from utils.capabilities import Capabilities
from utils.capabilities.serializers import (
    CapabilityResultSerializer,
    capability_map_serializer,
)

# Re-exported: this module was the original home, and the org
# serializers barrel still names it.
__all__ = [
    'CapabilityResultSerializer',
    'OrgCapabilitiesMapSerializer',
    'OrganizationCapabilitiesSerializer',
]


# Every registered slug, keyed by itself — this endpoint reports the
# whole registry rather than one resource's named affordances. Built at
# import time; the registry is populated by the time `utils.capabilities`
# finishes importing above.
OrgCapabilitiesMapSerializer = capability_map_serializer(
    'OrgCapabilitiesMapSerializer',
    {
        slug: slug
        for slug in Capabilities.registered()
        if not slug.startswith('admin.')
    },
)


class OrganizationCapabilitiesSerializer(serializers.Serializer):
    """The endpoint's top-level payload: a slug → result map."""

    capabilities = OrgCapabilitiesMapSerializer(
        help_text=(
            "Every registered org capability's outcome for the caller "
            'on this organisation.'
        ),
    )
