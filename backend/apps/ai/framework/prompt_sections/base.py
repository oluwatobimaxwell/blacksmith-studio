"""`PromptSection` ABC + shared section helpers.

A `PromptSection` is one block of the agent's system prompt. Each
section knows when it applies (returning '' to opt out, e.g. memory
blocks on chat). `BaseAgent.build_system_prompt` is just a list of
sections rendered and joined.
"""

from __future__ import annotations

from abc import ABC, abstractmethod

from apps.projects.models import ProjectMode
from apps.users.models import CustomUser

from apps.ai.framework.channel import Channel
from apps.ai.framework.context import AgentContext


#: For the blocks that exist to teach: an apprentice's level, their arc,
#: their growth feed. A professional project has none of them.
TEACHING = frozenset({ProjectMode.APPRENTICESHIP})


def user_first_name(user: CustomUser) -> str:
    return user.first_name or user.email.split('@')[0]


def prompt_excerpt(text: str, limit: int) -> str:
    """Prose collapsed to one line and cut to `limit`, on a word.

    Prompt blocks quote rows written for humans — ticket bodies, notes,
    briefs — and those carry blank lines and headings that read as
    structure the model then imitates. Collapsing the whitespace keeps
    a quoted body a quoted body, and the cut keeps one long ticket from
    crowding out the instructions underneath it.
    """
    collapsed = ' '.join((text or '').split())
    if len(collapsed) <= limit:
        return collapsed
    return collapsed[:limit].rsplit(' ', 1)[0] + '…'


#: Sprint goals are written for humans and run long: enough to know
#: what the sprint is for, not so much it crowds out the instructions.
SPRINT_GOAL_CHARS = 400


def sprint_window(sprint) -> str:
    """When a sprint runs, and whether it has slipped past its end."""
    overdue = ' — now overdue' if sprint.is_overdue else ''
    return f'Runs {sprint.start_date.isoformat()} to {sprint.end_date.isoformat()}{overdue}'


class PromptSection(ABC):
    """One block of the system prompt."""

    #: The project modes this block belongs to; None for every mode.
    modes: frozenset[str] | None = None

    def applies_to(self, ctx: AgentContext) -> bool:
        return self.modes is None or ctx.mode in self.modes

    @abstractmethod
    def render(self, ctx: AgentContext) -> str:
        """Return the rendered block. Return '' to opt out of being
        included for this `ctx` (e.g. voice-only sections on chat)."""


class _VoiceOnlySection(PromptSection):
    """Convenience base for sections that only render on voice."""

    def render(self, ctx: AgentContext) -> str:
        if ctx.channel != Channel.VOICE:
            return ''
        return self._render_voice(ctx)

    @abstractmethod
    def _render_voice(self, ctx: AgentContext) -> str: ...


class _ChatOnlySection(PromptSection):
    """Convenience base for sections that only render on chat."""

    def render(self, ctx: AgentContext) -> str:
        if ctx.channel != Channel.CHAT:
            return ''
        return self._render_chat(ctx)

    @abstractmethod
    def _render_chat(self, ctx: AgentContext) -> str: ...
