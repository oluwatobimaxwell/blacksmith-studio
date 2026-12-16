from __future__ import annotations

from typing import TYPE_CHECKING

from apps.ai.services.agent_router import AgentCandidate, RoutingRequest
from apps.ai.framework.models.usage_scope import UsageScope

if TYPE_CHECKING:
    from apps.projects.models import Project
    from apps.users.models import CustomUser

    from apps.ai.models import Conversation


SLUG_GENERAL = 'general'
SLUG_NEEDS_CLARIFICATION = 'needs_clarification'
SPECIAL_SLUGS = (SLUG_GENERAL, SLUG_NEEDS_CLARIFICATION)


def build_channel_routing_request(
    *,
    message: str,
    topic: str,
    candidates: list[AgentCandidate],
    user: 'CustomUser | None' = None,
    project: 'Project | None' = None,
    conversation: 'Conversation | None' = None,
) -> RoutingRequest:
    """Compose a `RoutingRequest` with channel-routing defaults: no
    @mention parsing (channels carry an explicit target field),
    deterministic name-match for spoken-name addressing ("Tunde,
    …"), the standard special exits, and the topic surfaced as
    context."""
    return RoutingRequest(
        instruction=message,
        context=f'Channel topic: {(topic or "").strip() or "(none)"}',
        candidates=list(candidates),
        parse_mentions=False,
        match_by_name=True,
        special_exits=SPECIAL_SLUGS,
        scope=UsageScope(
            user=user, project=project, conversation=conversation,
        ),
    )


__all__ = [
    'SLUG_GENERAL',
    'SLUG_NEEDS_CLARIFICATION',
    'SPECIAL_SLUGS',
    'build_channel_routing_request',
]
