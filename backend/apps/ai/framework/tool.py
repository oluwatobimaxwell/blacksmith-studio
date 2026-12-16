"""Base class for tools an agent can call.

A tool is just a Python callable wrapped in a (name, description,
input_schema) triple so we can advertise it to the model and dispatch
back into it. Tools execute server-side, receive the `AgentContext` (so
they can scope to the right user/project), and return a JSON-serializable
result — the runner converts that into a `tool_result` content block.
"""

from __future__ import annotations

from abc import ABC, abstractmethod
from typing import Any, ClassVar

from apps.ai.framework.channel import Channel
from apps.ai.framework.context import AgentContext


def ok(**fields: Any) -> dict[str, Any]:
    """A tool result the agent should act on."""
    return {'ok': True, **fields}


def fail(reason: str, message: str) -> dict[str, Any]:
    """A tool result the agent should explain.

    `reason` is for us — it is what gets logged and matched on.
    `message` is for the agent to say out loud, so it is written as
    something a person would want to hear rather than as an error.
    """
    return {'ok': False, 'reason': reason, 'message': message}


def billing_refusal(exc: Exception) -> dict[str, Any]:
    """A plan or standing refusal as a tool result for the person, under
    the code the API's 402 carries."""
    from apps.billing.quota_resolution import describe_refusal

    return fail(exc.code, describe_refusal(exc))


class Tool(ABC):
    """Subclass and fill in name/description/input_schema + handle()."""

    name: ClassVar[str]
    description: ClassVar[str]
    input_schema: ClassVar[dict[str, Any]]
    """JSON Schema dict — passed straight to Anthropic's tool spec."""

    channels: ClassVar[frozenset[Channel]] = frozenset(
        {Channel.CHAT, Channel.VOICE},
    )
    """Which channels this tool is exposed on. Tools that need
    `ctx.conversation` or `ctx.run` should narrow to `{Channel.CHAT}`."""

    excluded_conversation_kinds: ClassVar[frozenset[str] | None] = None
    """Which `ConversationKind` values this tool is withheld in.

    The inverse of `conversation_kinds`, and the one to reach for when a
    tool belongs almost everywhere. Naming the exceptions keeps a tool
    that is right by default from having to enumerate every kind — and
    keeps a *new* kind working without anyone remembering to add it.

    A thread with a narrow purpose is the case: a tutoring session is
    about one concept, so the sprint board is not on the table. Withheld
    rather than defended at runtime, because a tool the model can see is
    a tool it will reach for — the tutor opened a lesson by checking
    tickets, which is what a visible `read_tasks` invites."""

    conversation_kinds: ClassVar[frozenset[str] | None] = None
    """Which `ConversationKind` values this tool is exposed in. `None`
    means every kind, which is the right answer for almost all of them.

    The second axis of the same idea as `channels`: a tool that can only
    ever succeed on one surface should not be advertised on the others.
    Without it a surface-specific tool ships its spec to every agent on
    every turn product-wide and defends itself at runtime, paying tokens
    on each request and inviting calls that can only be refused. A tool
    that declares kinds is withheld when the kind is unknown (a voice
    call has no conversation), since it could not act on it anyway."""

    ends_call: ClassVar[bool] = False
    """True for a tool whose success ends the voice call it was called on, after the agent's goodbye."""

    is_write: ClassVar[bool] = False
    """True for tools that mutate project / sprint / task state.
    Permission gates (e.g. `CommentThreadToolPolicy`) use this to
    strip writes from agents that aren't authorised to act on the
    current surface."""

    project_modes: ClassVar[frozenset[str] | None] = None
    """Which project modes the tool is loaded for; `None` for every mode.
    `DIRECTED` offers it to people who can direct the agents (see
    `framework.direction`), so a tool that does what it is told is never
    in front of a learner or a candidate."""

    @classmethod
    def serves_mode(cls, mode: str, *, can_direct: bool = False) -> bool:
        if cls.project_modes is None or mode in cls.project_modes:
            return True
        from apps.ai.framework.direction import DIRECTED

        return can_direct and DIRECTED in cls.project_modes

    @classmethod
    def is_offered(cls, ctx: AgentContext) -> bool:
        """Whether this turn can use it at all, for a tool that only works
        while something is under way, such as ending a meeting."""
        return True

    @abstractmethod
    def handle(self, ctx: AgentContext, **kwargs: Any) -> Any:
        """Execute the tool. Return value must be JSON-serializable."""

    def run(self, ctx: AgentContext, **kwargs: Any) -> Any:
        """`handle`, with the workspace's plan or standing saying no
        turned into a `fail` the agent passes on: the same sentence the
        app would show, never the exception's own text. Every surface
        that runs tools calls this rather than `handle`."""
        from apps.billing.exceptions import BILLING_REFUSALS

        try:
            return self.handle(ctx, **kwargs)
        except BILLING_REFUSALS as exc:
            return billing_refusal(exc)

    def to_spec(self) -> dict[str, Any]:
        """Anthropic tool definition payload."""
        return {
            'name': self.name,
            'description': self.description,
            'input_schema': self.input_schema,
        }
