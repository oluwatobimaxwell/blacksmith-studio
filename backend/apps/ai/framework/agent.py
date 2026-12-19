"""Abstract agent base class.

Every concrete agent subclasses `BaseAgent` and fills out:
  - `slug`                       — stable identifier used in URLs +
                                   the registry
  - `role_key`                   — short identifier for the *role*
                                   the agent fills ("em", "tl", "pm"
                                   …). Lets surfaces look up the
                                   agent by what they do, not by who
                                   they are.
  - `team`                       — sub-team the agent belongs to
  - `persona`                    — `AgentPersona` instance (who they
                                   are)
  - `chat_prompt_builder_class`  — class whose `build(ctx)` returns
                                   the agent's chat-channel role
                                   prompt. Instantiated once per
                                   agent instance.
  - `tools`                      — list of `Tool` subclasses they're
                                   allowed to call

For agents whose voice script is the generic "you're the {role} on
a 1:1 call" framing, no override is needed — `build_voice_role_prompt`
defaults to `default_voice_role_prompt`. Agents with a custom voice
script (today: the EM) override `build_voice_role_prompt` instead.

The agent class itself stays thin: it composes a list of
`PromptSection` instances and renders them in order. State lives
in the DB; behaviour lives in the sections + the agent's own role
prompt.
"""

from __future__ import annotations

from abc import ABC
from typing import ClassVar, Protocol

from utils.by_mode import DEFAULT_MODE

from apps.ai.framework.call_profiles import profile_for
from apps.ai.framework.channel import Channel
from apps.ai.framework.context import AgentContext
from apps.ai.framework.persona import AgentPersona
from apps.ai.framework.prompt_sections import (
    ActiveSprintSection,
    TaskOrderSection,
    WorkSubjectSection,
    ChatToolUseSection,
    CurrentTimeSection,
    HumanTeammatesSection,
    PersonaHeaderSection,
    ProjectContextSection,
    ProjectDocsSection,
    PromptSection,
    RolePromptSection,
    UserContextSection,
    WorkspaceContextSection,
    user_first_name,
)
from apps.ai.framework.models import AIModel
from apps.ai.framework.models.roles import ModelRoles
from apps.ai.framework.team import Team
from apps.ai.framework.tool import Tool


class ChatPromptBuilder(Protocol):
    """Structural type for chat prompt builders.

    Each agent points `chat_prompt_builder_class` at a class that
    matches this — typically `<Role>PromptBuilder` under the agent's
    `prompts/` package. `build(ctx)` returns the chat-channel role
    prompt as a plain string."""

    def build(self, ctx: AgentContext) -> str: ...


class BaseAgent(ABC):
    slug: ClassVar[str]
    role_key: ClassVar[str]
    persona: ClassVar[AgentPersona]
    team: ClassVar[Team]
    """Sub-team this agent belongs to. Drives the intro walkthrough's
    grouped reveal and any UI that wants to render the roster
    grouped instead of as a flat list."""

    is_project_teammate: ClassVar[bool] = True
    """Joins every project's team: its roster, the other agents'
    prompts, mentions and task assignment. False for an agent who works
    for a hiring team instead, read through `agent_registry.teammates`."""

    chat_prompt_builder_class: ClassVar[type[ChatPromptBuilder]]
    """Class whose `build(ctx)` returns this agent's chat-channel
    role prompt. Set on the subclass; the base instantiates it once
    per agent and caches the instance on `self._chat_prompt_builder`."""

    tools: ClassVar[list[type[Tool]]] = []
    """Agent-specific tools — set on the subclass. The base `tools_for`
    merges these with `implicit_tools` so every agent automatically
    gets the cross-cutting surface."""

    def model_for_user(self, user) -> AIModel:
        """The configured provider's chat model, for every plan: credits,
        not the plan, pay for AI work."""
        return ModelRoles().model(ModelRoles.CHAT)

    @classmethod
    def implicit_tools(cls) -> list[type[Tool]]:
        """Tools the agent gets without declaring them."""
        return []

    def __init_subclass__(cls, *, is_base: bool = False, **kwargs: object) -> None:
        """Fail fast on misconfigured subclasses — better to crash at
        import time than at the first user message."""
        super().__init_subclass__(**kwargs)
        if is_base or getattr(cls, '__abstractmethods__', None):
            return
        required = (
            'slug',
            'role_key',
            'persona',
            'team',
            'chat_prompt_builder_class',
        )
        for name in required:
            if not hasattr(cls, name) or getattr(cls, name) is None:
                raise TypeError(
                    f'{cls.__name__} must declare a class-level `{name}`.'
                )

    def __init__(self) -> None:
        self._sections: list[PromptSection] = self._build_sections()
        self._chat_prompt_builder: ChatPromptBuilder = (
            self.chat_prompt_builder_class()
        )

    # ── role-prompt dispatch ───────────────────────────────────────────

    def build_role_prompt(self, ctx: AgentContext) -> str:
        """Route to the per-channel prompt. Subclasses generally
        leave this alone — they override the channel-specific halves
        (`build_chat_role_prompt` / `build_voice_role_prompt`) when
        their behaviour differs from the defaults.

        The call profile answers first, and deliberately: what the
        agent is doing on a tutoring thread does not depend on whether
        the apprentice typed it or said it, and the two halves answering
        separately is how they drifted. Voice fell through to "you are
        the {role} on a 1:1 call about project X" — the last thing in
        the prompt, contradicting the tutoring section above it — and
        the tutor ran a check-in instead of a lesson. A profile that has
        nothing to say returns `None` and the agent's own half stands.
        """
        framing = profile_for(ctx).role_prompt(ctx, persona=self.persona)
        if framing is not None:
            return framing
        if ctx.channel == Channel.VOICE:
            return self.build_voice_role_prompt(ctx)
        return self.build_chat_role_prompt(ctx)

    def build_chat_role_prompt(self, ctx: AgentContext) -> str:
        """Default: delegate to the configured chat builder. Agents
        whose chat path needs more than that override here (the EM,
        for example, picks its builder by conversation kind)."""
        return self._chat_prompt_builder.build(ctx)

    def build_voice_role_prompt(self, ctx: AgentContext) -> str:
        """Default: prefer the scheduled-meeting builder when the
        active call has an agenda title on `Call.agenda`; otherwise
        fall back to the generic "you are the {role} on a 1:1 call"
        framing.

        Agents with per-ceremony scripts (EMAgent's growth review /
        interview) override this method and invoke
        `_maybe_meeting_role_prompt` in whichever slot they want
        alongside their own defaults.
        """
        meeting = self._maybe_meeting_role_prompt(ctx)
        if meeting is not None:
            return meeting
        return self.default_voice_role_prompt(ctx)

    def _maybe_meeting_role_prompt(
        self, ctx: AgentContext,
    ) -> str | None:
        """Render the shared meeting role prompt when this call is a
        scheduled meeting with an agenda title on `Call.agenda`.
        Returns `None` when there's no meeting shape — the caller
        falls through to its own default.

        Extracted from `build_voice_role_prompt` so agent-specific
        overrides can invoke it in the exact slot they want without
        reimplementing the fetch + gate logic.
        """
        from apps.ai.framework.meeting_prompt_builder import MeetingPromptBuilder
        return MeetingPromptBuilder().build(ctx=ctx, persona=self.persona)

    def default_voice_role_prompt(self, ctx: AgentContext) -> str:
        """Generic 1:1 call framing — first-person identity + project
        anchor. Available to `build_voice_role_prompt` overrides that
        still want it as a fallback for some sub-flow.

        Note: per-turn cadence rules ("one question at a time", "stay
        on thread", etc.) live in `VoiceFloor._FOCUS`, not here — the
        floor renders on every voice turn regardless of which role
        prompt the agent picks, so we don't repeat the rule here.
        """
        first = user_first_name(ctx.user)
        project_clause = (
            f'on project "{ctx.project.name}"' if ctx.project is not None
            else 'with no specific project in scope right now'
        )
        return (
            f'You are the {self.persona.role} on this team, on a 1:1 '
            f'voice call with {first} {project_clause}. Stay in role. '
            'Anchor what you say to what you can actually see in the '
            'context above; do not invent facts.'
        )

    # ── system-prompt composition + tooling ────────────────────────────

    def build_system_prompt(self, ctx: AgentContext) -> str:
        """Render the full system prompt for this agent on this turn.

        Sections decide internally whether they apply to `ctx.channel`,
        and say which project modes they belong to. Empty sections are
        dropped from the output.
        """
        return '\n\n'.join(
            rendered
            for rendered in (section.render(ctx) for section in self._sections if section.applies_to(ctx))
            if rendered
        )

    def tools_for(
        self, channel: Channel, *, conversation_kind: str | None = None,
        project_mode: str = DEFAULT_MODE,
        can_direct: bool = False,
    ) -> list[Tool]:
        """The agent's tools on this surface (`tool_classes_for`), ready to run."""
        return [
            tool_cls()
            for tool_cls in self.tool_classes_for(
                channel, conversation_kind=conversation_kind, project_mode=project_mode, can_direct=can_direct,
            )
        ]

    def tool_classes_for(
        self, channel: Channel, *, conversation_kind: str | None = None,
        project_mode: str = DEFAULT_MODE,
        can_direct: bool = False,
    ) -> list[type[Tool]]:
        """The agent's tools, filtered to those allowed on
        this surface via `Tool.channels` and `Tool.conversation_kinds`.
        Implicit tools (the cross-cutting surface every agent shares)
        come first; agent-specific tools follow. Of those offered here,
        a second tool by a name already taken is dropped, so an agent can
        re-declare an implicit tool, or hold a role's tool and the
        `directed` copy a bundle brings, without advertising it twice.
        A project teammate then has the project's work whoever it is
        (`project_work_tools`), its role's own copies standing."""
        seen: set[str] = set()
        ordered: list[type[Tool]] = []
        for tool_cls in (*self.implicit_tools(), *self.toolset_for(conversation_kind), *self.project_work_tools()):
            if tool_cls.name in seen:
                continue
            if channel not in tool_cls.channels:
                continue
            if not tool_cls.serves_mode(project_mode, can_direct=can_direct):
                continue
            kinds = tool_cls.conversation_kinds
            if kinds is not None and conversation_kind not in kinds:
                continue
            barred = tool_cls.excluded_conversation_kinds
            if (
                barred is not None
                and conversation_kind is not None
                and conversation_kind in barred
            ):
                continue
            seen.add(tool_cls.name)
            ordered.append(tool_cls)
        return ordered

    @classmethod
    def project_work_tools(cls) -> list[type[Tool]]:
        """What any agent of this kind does on a project when a colleague asks."""
        return []

    def turn_tools(self, ctx: AgentContext) -> list[Tool]:
        """Tools this turn alone has, made for its project and person, such as the apps the project has on: after
        the agent's own, and never in place of one."""
        return []

    def toolset_for(self, conversation_kind: str | None) -> list[type[Tool]]:
        """The agent's own tools that a conversation of this kind loads at all, before each tool's own filters. All
        of them, unless an agent does different jobs in different kinds of conversation."""
        return self.tools

    @property
    def display_name(self) -> str:
        return self.persona.name

    # ── section composition ───────────────────────────────────────────

    def _build_sections(self) -> list[PromptSection]:
        """Order matters; subclasses may override to add or reorder."""
        return [
            PersonaHeaderSection(self.persona),
            CurrentTimeSection(),
            UserContextSection(),
            WorkspaceContextSection(),
            ProjectContextSection(),
            HumanTeammatesSection(),
            ProjectDocsSection(),
            WorkSubjectSection(),
            ActiveSprintSection(),
            TaskOrderSection(),
            RolePromptSection(self),
            ChatToolUseSection(),
        ]
