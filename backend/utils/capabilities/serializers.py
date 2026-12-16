"""Serializer shapes for emitting capability outcomes to the client.

Lives beside the capability layer rather than in whichever app first
needed it: any resource can carry its caller's capabilities, and the
wire shape has to be the same one everywhere or the frontend ends up
with a per-endpoint reader.

A resource names its actions in its own words — a task's payload says
`can_delete`, not `can_manage_project` — while the policy behind the
key stays a registered capability. That way the button on screen reads
as the action it performs, and the rule it obeys is still declared in
one place.
"""

from __future__ import annotations

from functools import cached_property
from typing import Any, ClassVar

from rest_framework import serializers

from utils.capabilities.orchestrator import Capabilities


class CapabilityResultSerializer(serializers.Serializer):
    """One capability outcome — mirrors `CapabilityResult.to_dict()`."""

    state = serializers.BooleanField(
        help_text='True when the caller may perform this action.',
    )
    reason = serializers.CharField(
        allow_blank=True,
        help_text=(
            'Short user-facing explanation when `state` is False. '
            'Empty string on allow.'
        ),
    )


def capability_map_serializer(
    name: str, mapping: dict[str, str],
) -> type[serializers.Serializer]:
    """A Serializer class with one `CapabilityResultSerializer` field
    per payload key in `mapping` (`{key: capability_slug}`).

    Named fields rather than a `DictField` so drf-spectacular emits a
    typed schema — the frontend sees `capabilities.can_delete` in the
    generated types instead of an unnamed property.
    """
    registry = Capabilities.registered()
    fields: dict[str, Any] = {
        key: CapabilityResultSerializer(
            help_text=getattr(registry.get(slug), 'description', '') or slug,
        )
        for key, slug in mapping.items()
    }
    return type(name, (serializers.Serializer,), fields)


def capability_payload(
    capabilities: Capabilities,
    mapping: dict[str, str],
    **scope: Any,
) -> dict[str, dict[str, bool | str]]:
    """`{key: {state, reason}}` for `mapping`'s slugs against one scope.

    Takes the orchestrator rather than a request so a list serializer
    can pass one instance across every row — its cache is what stops
    the same question being asked once per item. An anonymous or
    request-less caller needs no special case here: `check` already
    denies them, with the wording the framework owns.
    """
    return {
        key: capabilities.check(slug, **scope).to_dict()
        for key, slug in mapping.items()
    }


# Serializer support for a `capabilities` field.
#
# Carries the one piece every capability-bearing serializer needs and
# would otherwise hand-roll: a single orchestrator for the whole
# serialization pass. DRF's `ListSerializer` reuses one child across
# rows, so caching it here is what collapses a page of results into one
# authorisation query rather than one per row.
#
# A subclass declares the field, its map, and the scope:
#
#     class TaskSerializer(CapabilitySerializerMixin, ModelSerializer):
#         capability_map = {'can_delete': 'can_manage_project'}
#         capabilities = serializers.SerializerMethodField()
#
#         @extend_schema_field(TaskCapabilities())
#         def get_capabilities(self, obj):
#             return self.capabilities_for(project=obj.sprint.project)
#
# Deliberately undocumented as a *docstring*: drf-spectacular reads the
# serializer's `__doc__`, and a mixin first in the MRO would publish
# these implementation notes as the resource's API description.
class CapabilitySerializerMixin:
    #: `{payload key: capability slug}` for this resource.
    capability_map: ClassVar[dict[str, str]] = {}

    @cached_property
    def capability_orchestrator(self) -> Capabilities:
        """Named apart from the `capabilities` *field* a subclass
        declares — same word, different jobs, and shadowing one with
        the other is a confusing failure."""
        return Capabilities(self.context.get('request'))

    def capabilities_for(self, **scope: Any) -> dict[str, dict[str, bool | str]]:
        return capability_payload(
            self.capability_orchestrator, self.capability_map, **scope,
        )
