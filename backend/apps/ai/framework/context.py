"""Per-run context passed to prompt builders and tool handlers.

A `Conversation` is the natural scope for everything an agent needs to
see (history, participants), so the context carries the conversation
itself plus the active agent's `AgentRun`. The `user` and `project` are
denormalised onto the context for ergonomic access — they're derivable
from the conversation but reaching for them is a one-liner this way.

`channel` says whether the agent is on text DMs or a voice call. The
prompt builders and tool dispatchers both branch on it.
"""

from dataclasses import dataclass
from functools import cached_property
from datetime import datetime
from typing import TYPE_CHECKING, Any

from apps.projects.models import Project
from utils.by_mode import ByMode
from apps.users.models import CustomUser

from apps.ai.models import AgentRun, Call, Conversation, Message
from apps.ai.framework.channel import Channel

if TYPE_CHECKING:
    from apps.comments.models import Comment
    from apps.organizations.services import WorkspaceStanding


@dataclass(frozen=True)
class AgentContext:
    user: CustomUser
    """The user who triggered the current turn."""

    project: Project | None
    """The conversation's project. May be `None` for workspace-level
    channels."""

    conversation: Conversation | None = None
    """The conversation this run lives in. `None` on a voice call,
    which has no `Conversation` row."""

    run: AgentRun | None = None
    """The active agent's run within `conversation`. `None` on a voice
    call."""

    channel: Channel = Channel.CHAT
    """Whether the agent is speaking via text DMs or a voice call."""

    message: Message | None = None
    """The assistant turn whose tool calls are being dispatched.

    Set by `ToolDispatcher` for the duration of one turn. Tools that
    attach something to the message they were called from read it here
    rather than re-deriving it — "the newest assistant row on this run"
    is the right answer today and a query plus a tie-break to get it."""

    agent_slug: str = ''
    """Optional override of the active agent's slug. Set by surfaces
    that run an agent without an `AgentRun` row (e.g. the task-comment
    reply pipeline). When set, takes precedence over `run.agent_slug`
    for actor attribution in tool calls."""

    call_id: str = ''
    """Active voice-call id when the agent is speaking on a call. Tools
    that stamp call-scoped state (record_performance, end_meeting) read
    this so the model doesn't have to know the id."""

    call: Call | None = None
    """Pre-fetched `Call` row when the caller has one in hand — voice
    session bootstrap threads it here so prompt builders read `Call`
    fields (agenda, ceremony_kind, etc.) without an extra DB query.
    Kept as an optional so legacy callers that only know `call_id`
    still work; builders lazy-fetch when it's absent."""

    comment: 'Comment | None' = None
    """The comment being replied to, on the comment-thread surface.

    That surface has no `Conversation` at all — the thread is the
    comments on a task — so a tool that needs to read what was actually
    said there has nothing else to go on. Set by the reply runner."""

    wrap_up_since: datetime | None = None
    """Set on a session wrap-up run. When present, the agent is being
    asked to debrief the chat stretch from this timestamp onward —
    file `record_performance` only, no user-facing output. Prompt
    sections and the wrap-up service both read this flag."""

    wrap_up_call_id: str = ''
    """Set on a post-call wrap-up run. When present, the agent is
    debriefing the call's transcript and should file
    `record_performance` only, no user-facing output."""

    transcript_call_id: str = ''
    """The call a post-meeting drafting run reads its transcript from.
    Only for checking what was said on it: unlike `call_id` it switches
    on no call-only prompt section."""

    ceremony_artifact_kind: str = ''
    """Set on a post-meeting artifact-drafting run for a ceremony.
    Carries the artifact kind ('requirements', 'sprint_roadmap',
    etc.) so the directive prompt section can activate with the
    right instructions and the right write-tool exposed."""

    @property
    def acting_agent_slug(self) -> str:
        """The teammate this run speaks as: the override when a surface
        set one, else the run's own."""
        if self.agent_slug:
            return self.agent_slug
        return (self.run.agent_slug or '') if self.run is not None else ''

    @property
    def heard_call_id(self) -> str:
        """The call this run is about, whether it is live, being
        debriefed or being drafted from. Empty off a call."""
        return self.call_id or self.wrap_up_call_id or self.transcript_call_id

    @property
    def mode(self) -> str:
        """The project's mode, which decides whether the agent teaches or
        works alongside. No project is today's default, the teaching one."""
        return ByMode.mode_of(self.project)

    @property
    def can_direct(self) -> bool:
        """Whether the person here may direct the agents: a colleague on a
        professional project, not a learner or a candidate."""
        from apps.ai.framework.direction import can_direct

        return can_direct(self.mode, self.standing)

    @cached_property
    def latest_view(self) -> dict[str, Any]:
        """The page the person's latest message in the conversation was sent from; empty when it names none."""
        from apps.ai.models import MessageRole

        if self.conversation is None:
            return {}
        return (
            self.conversation.messages.filter(role=MessageRole.USER, deleted_at__isnull=True)
            .order_by('-created_at').values_list('view', flat=True).first()
        ) or {}

    @cached_property
    def standing(self) -> 'WorkspaceStanding | None':
        """Who the user is in the project's workspace; None with no project."""
        if self.project is None:
            return None
        from apps.organizations.services import WorkspaceStandingService

        return WorkspaceStandingService().for_project(user=self.user, project=self.project)
