"""A plain 1:1 — no agenda, no lesson. The default."""

from __future__ import annotations

from typing import TYPE_CHECKING

from apps.ai.framework.call_profiles.base import CallProfile

if TYPE_CHECKING:
    from apps.ai.framework.context import AgentContext
    from apps.ai.framework.persona import AgentPersona


class DirectCallProfile(CallProfile):
    """Adds nothing but the shared closing rule.

    `role_prompt` returns `None` on purpose: an agent's own channel
    prompt already says who it is on a 1:1, and agents override that
    half for their own flows (the EM's interview, for one). A profile
    that spoke here would silently outrank them.
    """

    def role_prompt(
        self, ctx: 'AgentContext', *, persona: 'AgentPersona',
    ) -> str | None:
        return None
