"""Service-layer exceptions. Kept in their own module so views can import
them without pulling in the full service class (and its dependencies)
at module-load time."""

from utils.refusal import Refusal


class ConversationAccessDenied(Refusal, PermissionError):
    """The user is not a participant in (or owner of) this conversation."""


class ConversationClearForbidden(Refusal, PermissionError):
    """The user can see this conversation but may not clear its
    history. Channels are shared team space, so wiping one is reserved
    for the project's owner and staff of an overseeing academy."""


class ConversationArchiveForbidden(Refusal, PermissionError):
    """The user is in this channel but may not archive it. Archiving
    can't be undone, so it carries the same authority as clearing."""


class RunNotResumable(Refusal, RuntimeError):
    """The targeted `AgentRun` is in a state that can't accept a new turn."""


class AgentNotInConversation(LookupError):
    """The requested target agent isn't participating in this conversation."""


class NoAgentToRespond(LookupError):
    """A message was sent but the caller didn't pick a target agent and
    there isn't exactly one agent in the conversation to default to."""


class PlanAccessDenied(PermissionError):
    """The user does not own the targeted DevelopmentPlan."""


class PlanNotActionable(RuntimeError):
    """Tried to accept/defer a plan that isn't in `draft` status."""


class CarryoverNotEligible(RuntimeError):
    """Tried to carry a prior calibration forward when the user has no
    accepted plan with a matching focus (or is already calibrated on the
    target project)."""


class ChannelTopicRequired(Refusal, ValueError):
    """A channel-kind conversation was started without a topic, but
    every channel must declare what it's about."""


class ChannelClosed(Refusal, RuntimeError):
    """Tried to act on (post in, add members to) a channel that is
    already closed."""


class ChannelOnlyOperation(Refusal, RuntimeError):
    """A channel-only action was attempted on a non-channel
    conversation."""


class DirectMessageNotAllowed(Refusal, ValueError):
    """A human↔human DM was requested against an invalid target — no
    project, the wrong participant count, or someone who isn't an active
    member of the project."""


class MessageNotFound(Refusal, LookupError):
    """The referenced message doesn't exist in this conversation (or has
    already been unsent)."""


class MessageNotEditable(Refusal, ValueError):
    """Tried to edit/unsend a message that can't be managed — an agent
    turn, a message in a conversation that has agents, or an empty edit."""


class MessageEditForbidden(Refusal, PermissionError):
    """Tried to edit/unsend someone else's message. Only the original
    sender may manage their own turn."""


class MessageEditWindowClosed(Refusal, ValueError):
    """Tried to edit/unsend a message after its edit window elapsed —
    messages can only be changed for a short time after sending."""


class CannotRemoveLastMember(Refusal, RuntimeError):
    """Refusing to remove the only remaining agent in a channel — a
    channel without agents has no one to talk to."""


class MeetingHasNoAgents(RuntimeError):
    """A persisted call with no agent seated — nobody to meet with.
    Input can't produce this (the serializers require an agent); a
    row can."""


class MeetingAgendaRequired(ValueError):
    """A meeting was requested without an agenda. Every meeting must
    declare what it's about so the agents can stay on brief."""


class MeetingsNotHeld(PermissionError):
    """A meeting was asked for on a project whose workspace holds none:
    a team's. A 400 with `code='meetings_not_held'`."""

    DETAIL = "Team projects don't hold meetings."


class CallNotJoinable(RuntimeError):
    """The targeted scheduled call isn't in a state that can be
    joined (already in_progress, completed, cancelled, failed)."""


class MeetingNotSkippable(RuntimeError):
    """The meeting cannot be skipped: it is over, still locked, or the
    workspace asks everyone to hold their meetings."""


class CallNotCancellable(RuntimeError):
    """The targeted scheduled call isn't in a state that can be
    cancelled (already started / completed / cancelled)."""


class CallNotEditable(RuntimeError):
    """The targeted call isn't in a state that can be edited — only
    scheduled (un-started) meetings can have their details changed."""


class ProjectAccessDenied(PermissionError):
    """The user is not the owner of (or doesn't have access to) the
    referenced project."""


class CallRequiresProject(ValueError):
    """A voice call was started without a project. Every AI call must be
    scoped to a project so its usage bills to the right org — a
    project-less call would fall back to the caller's (often empty)
    personal wallet and silently go un-debited."""


class TutoringRequiresProject(ValueError):
    """A tutoring session was requested by someone with no active
    project. The tutor is expected to build its examples from the
    apprentice's own codebase, and the thread is reachable only under a
    project route — so a project-less session has nothing to teach from
    and nowhere to live."""


class TutoringProjectDenied(ValueError):
    """A tutoring session named a project the apprentice is not in.
    Refused rather than quietly ignored: the project decides which
    organisation the session's AI usage bills to, so falling back to a
    guess would let a caller charge someone else's org."""


class MemberSetupIncomplete(Refusal, ValueError):
    """A joining member tried to start their EM interview before picking
    their own archetype + focus. Without those the interview would open
    against the project owner's identity, so we refuse until the member
    has completed `membership_setup`."""
