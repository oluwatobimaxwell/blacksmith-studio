"""How one kind of call behaves, start to finish.

Every voice surface needs the same three answers — what am I doing
here, how do I close it, and what do I say when the clock runs out —
and each was answered in a different file, for a different reason, by
whoever needed it next. The meeting framing lived in a prompt builder,
the tutoring framing in a branch on `build_role_prompt`, the closing in
`LiveMeetingSection`, and the clock's final instruction in a module
constant in the realtime session. Adding a fourth kind of call meant
finding all four and getting each one right.

A profile is those answers in one object, chosen once from the call and
the thread it belongs to. Shared behaviour lives here on the base; a
surface that genuinely differs overrides only the part that differs —
which is how a tutoring call gets to end by asking "anything else?"
while a scheduled meeting still ends flat when its time is up.
"""

from __future__ import annotations

from abc import ABC, abstractmethod
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from apps.ai.framework.context import AgentContext
    from apps.ai.framework.persona import AgentPersona


class CallProfile(ABC):
    """Base for every kind of call. Subclasses override what differs."""

    @abstractmethod
    def role_prompt(
        self, ctx: 'AgentContext', *, persona: 'AgentPersona',
    ) -> str | None:
        """The framing for this call, or `None` to let the agent's own
        channel prompt stand. Returning `None` is the honest answer for
        a plain 1:1 — the agent's persona already says who it is."""

    def closing_directive(self, ctx: 'AgentContext') -> str:
        """How to end, rendered into the prompt from the first turn.

        Default is the one rule every call shares: a person is on the
        other end, so do not hang up on them. Voice makes this sharper
        than chat — a closed socket is silence, with no thread left on
        screen to reread.
        """
        return '\n'.join([
            'ENDING THE CALL',
            '- Do not end while they might still be mid-thought. Say '
            'what you think is left, ask whether there is anything '
            'else, and wait for their answer.',
            '- Once they say they are done: one short line to close it '
            'off, say goodbye, and only then call `end_meeting`. The '
            'room shuts the moment that tool returns, so anything you '
            'have not said is lost.',
            '- Never call `end_meeting` in the same breath as your last '
            'point. They have not had a turn yet.',
        ])

    def wrap_up_instructions(self, *, agent_name: str) -> str:
        """What the model is told when the clock runs out.

        Terse by default, and deliberately: time being up is not an
        invitation to open something new. A profile whose sessions have
        no clock will never see this.
        """
        return (
            'The scheduled time for this call is up. Bid everyone a '
            'warm, brief farewell now — one or two sentences at most. '
            'Thank the apprentice (and any teammates) by name if you '
            'can. Do NOT open any new topic, ask any question, '
            'summarise the agenda, or propose a follow-up. This is your '
            f'final line. As {agent_name}, say goodbye, then call the '
            '`end_meeting` tool to close the room.'
        )
