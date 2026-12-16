"""`MeetingPromptBuilder` — the shared voice-mode prompt for a
scheduled meeting call.

Reads `Call.agenda['title']` and `Call.agenda['description']` off
the active call and renders them as the agent's role prompt: a
short mission line, the agenda text verbatim, and the walk-in-order
discipline that keeps the meeting from turning into free-form
mining of follow-up questions.

The shape mirrors the chat `InterviewPromptBuilder`: composition
over inheritance, one method per section, a single `.build(ctx=…,
persona=…)` entry point. Voice agents call this from
`BaseAgent.build_voice_role_prompt` — if the active call has an
agenda title, this builder wins; otherwise the caller falls back to
its default framing (default 1:1, or an agent-specific override).

`VoiceFloor` (rendered on every voice turn) already carries the
per-turn FOCUS + AGENDA rails — this builder supplies the specific
agenda those rails operate on.
"""

from __future__ import annotations

from typing import TYPE_CHECKING

from apps.ai.models import Call

if TYPE_CHECKING:
    from apps.ai.framework.context import AgentContext
    from apps.ai.framework.persona import AgentPersona


class MeetingPromptBuilder:
    def build(
        self,
        *,
        ctx: 'AgentContext',
        persona: 'AgentPersona',
    ) -> str | None:
        """Return the meeting role prompt when the active call has an
        agenda title. Return `None` when there's no meeting shape so
        the caller can fall through to its default voice framing."""
        call = self._call_for(ctx)
        if call is None or not call.is_meeting:
            return None
        agenda = call.agenda
        title = agenda['title'].strip()
        description = (agenda.get('description') or '').strip()
        user_first = _user_first_name(ctx.user)
        return '\n\n'.join([
            self._mission(
                persona=persona, title=title, user_first=user_first,
            ),
            self._agenda(description),
            self._discipline(),
        ])

    @staticmethod
    def _call_for(ctx: 'AgentContext') -> Call | None:
        # Prefer the pre-fetched `Call` the caller threaded onto the
        # context — session bootstrap has the row in hand, so a
        # refetch here is wasted work. Fall back to a `call_id`
        # lookup only for callers (older code paths, some tests) that
        # don't populate `ctx.call` yet.
        if ctx.call is not None:
            return ctx.call
        if not ctx.call_id:
            return None
        return Call.objects.filter(pk=ctx.call_id).first()

    @staticmethod
    def _mission(
        *, persona: 'AgentPersona', title: str, user_first: str,
    ) -> str:
        return (
            f'You are the {persona.role} on this team, on a scheduled '
            f'voice meeting with {user_first}. This meeting has a '
            f'specific agenda titled: "{title}". Your job is to walk '
            'through that agenda with them — one item at a time — '
            'and close when the agenda is done. This is not an open-'
            'ended catch-up; it is a working meeting with a fixed '
            'shape.'
        )

    @staticmethod
    def _agenda(description: str) -> str:
        if not description:
            return (
                'AGENDA\n'
                '(No detailed agenda was attached to this meeting. '
                'Open by asking the user what they want to cover, '
                'take their answer as the agenda, and walk it in '
                'order without mining follow-ups.)'
            )
        return 'AGENDA (walk in order, do not improvise)\n' + description

    @staticmethod
    def _discipline() -> str:
        # Deliberately terse — the voice-floor FOCUS + AGENDA blocks
        # already carry the general rules. This section is the
        # meeting-specific application of them.
        return (
            'HOW TO RUN THIS MEETING\n'
            '- Open briefly by naming the agenda so the user knows '
            'the shape of the call. One sentence, not a full speech.\n'
            '- Walk the agenda in order. Finish an item before moving '
            'to the next. Do not skip, reorder, or invent items.\n'
            '- One question per turn. Wait for the answer. Do not '
            'chain follow-ups or mine new questions from what the '
            'user just said.\n'
            '- If the user takes the conversation off-agenda, handle '
            'anything genuinely urgent (a blocker, real distress, a '
            'factual correction), then return to the agenda item you '
            'were on.\n'
            '- When the agenda is done, close. Do not fill the '
            'remaining time with new topics. "That is what I had — '
            'anything else on your side before we wrap?" is a fine '
            'ending.'
        )


def _user_first_name(user) -> str:
    if user is None:
        return 'the user'
    return (
        user.first_name
        or (user.email.split('@')[0] if user.email else 'the user')
    )
