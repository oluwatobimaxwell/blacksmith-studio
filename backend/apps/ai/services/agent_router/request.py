from __future__ import annotations

from dataclasses import dataclass, field

from apps.ai.framework.models.usage_scope import UsageScope
from apps.ai.services.agent_router.candidate import AgentCandidate


@dataclass(frozen=True)
class RoutingRequest:
    instruction: str
    context: str = ''
    candidates: list[AgentCandidate] = field(default_factory=list)
    explicit_target: str | None = None
    parse_mentions: bool = True
    # Deterministic match of any candidate's `name` as a whole word in
    # the instruction (voice users address each other by spoken name,
    # not @-handle). Runs after explicit_target / single-candidate /
    # parse_mentions and before LLM routing.
    match_by_name: bool = False
    special_exits: tuple[str, ...] = ()
    scope: UsageScope | None = None
