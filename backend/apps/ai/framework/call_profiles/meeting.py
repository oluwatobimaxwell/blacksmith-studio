"""A call with an agenda: several people, a clock, a thing to get through."""

from __future__ import annotations

from typing import TYPE_CHECKING

from apps.ai.framework.call_profiles.base import CallProfile

if TYPE_CHECKING:
    from apps.ai.framework.context import AgentContext
    from apps.ai.framework.persona import AgentPersona


class MeetingCallProfile(CallProfile):
    """The framing and close for an agenda'd call.

    Delegates the framing to `MeetingPromptBuilder`, which already owns
    it and is shared with the scheduled-call path.
    """

    def role_prompt(
        self, ctx: 'AgentContext', *, persona: 'AgentPersona',
    ) -> str | None:
        from apps.ai.framework.meeting_prompt_builder import MeetingPromptBuilder

        return MeetingPromptBuilder().build(ctx=ctx, persona=persona)

    def closing_directive(self, ctx: 'AgentContext') -> str:
        return '\n'.join([
            'ENDING THE MEETING',
            '- When the agenda is genuinely done, say so, give a '
            'one-line summary of what was decided, and check nobody has '
            'a last point before you close.',
            '- Then say goodbye and call `end_meeting`. Not before — '
            'the room shuts the moment it returns.',
            '- A quiet room is not a finished agenda. If nobody is '
            'talking, ask.',
        ])
