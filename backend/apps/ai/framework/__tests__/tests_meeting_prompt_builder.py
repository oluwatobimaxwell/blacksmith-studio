"""Behaviour for `MeetingPromptBuilder` — the shared voice-mode
prompt that turns `Call.agenda['title'] + ['description']` into an
agenda-driven role prompt.

Locks down two contracts:

 1. When the active call has an agenda title, the builder renders a
    prompt that names the meeting, quotes the description verbatim,
    and carries the walk-in-order discipline.
 2. When there's no meeting shape (no `call_id`, no agenda title),
    the builder returns `None` so callers can fall through to their
    own default framing — this is the escape hatch that keeps
    ad-hoc 1:1 calls on their existing voice builders.

Also checks the routing seam: `BaseAgent.build_voice_role_prompt`
prefers the meeting prompt over `default_voice_role_prompt` when
both apply.
"""

from __future__ import annotations

from datetime import timedelta

from django.test import TestCase
from django.utils import timezone

from studio.agent import StudioAgent
from apps.ai.framework.channel import Channel
from apps.ai.framework.context import AgentContext
from apps.ai.framework.meeting_prompt_builder import MeetingPromptBuilder
from apps.ai.models import Call, CallKind, CallStatus, CallType
from apps.projects.models import (
    Archetype, Project, SetupPath, Specialization,
)
from apps.users.models import CustomUser


def _seed_user() -> CustomUser:
    return CustomUser.objects.create_user(
        email='meeting@example.com', password='x', first_name='Tobi',
    )


def _seed_project(user: CustomUser) -> Project:
    return Project.objects.create(
        user=user, name='Forge',
        archetype=Archetype.STARTUP_SENIOR,
        specialization=Specialization.FULLSTACK,
        setup_path=SetupPath.NEW,
    )


def _seed_call(
    user: CustomUser, project: Project, *, agenda: dict,
) -> Call:
    now = timezone.now()
    return Call.objects.create(
        user=user, project=project,
        kind=CallKind.ONE_TO_ONE,
        type=CallType.SCHEDULED,
        status=CallStatus.IN_PROGRESS,
        started_at=now,
        scheduled_at=now - timedelta(minutes=5),
        scheduled_duration_minutes=30,
        agenda=agenda,
    )


class MeetingPromptBuilderTests(TestCase):
    def setUp(self) -> None:
        self.user = _seed_user()
        self.project = _seed_project(self.user)
        self.agent = StudioAgent()

    def test_returns_none_when_no_call_id(self) -> None:
        # Ad-hoc 1:1 without a persisted Call in context. Builder
        # yields None so the caller falls through to its own default.
        ctx = AgentContext(
            user=self.user, project=self.project, channel=Channel.VOICE,
        )
        result = MeetingPromptBuilder().build(
            ctx=ctx, persona=self.agent.persona,
        )
        self.assertIsNone(result)

    def test_returns_none_when_agenda_has_no_title(self) -> None:
        # Some legacy calls have an empty agenda JSON — no title, no
        # description. Do not fabricate a meeting shape for them.
        call = _seed_call(self.user, self.project, agenda={})
        ctx = AgentContext(
            user=self.user, project=self.project,
            channel=Channel.VOICE, call_id=str(call.id),
        )
        result = MeetingPromptBuilder().build(
            ctx=ctx, persona=self.agent.persona,
        )
        self.assertIsNone(result)

    def test_renders_title_and_description_verbatim(self) -> None:
        call = _seed_call(
            self.user, self.project,
            agenda={
                'title': 'Sprint 3 kickoff',
                'description': (
                    '1. Confirm the sprint goal.\n'
                    '2. Walk the drafted tasks.\n'
                    '3. Agree on assignees.'
                ),
            },
        )
        ctx = AgentContext(
            user=self.user, project=self.project,
            channel=Channel.VOICE, call_id=str(call.id),
        )
        result = MeetingPromptBuilder().build(
            ctx=ctx, persona=self.agent.persona,
        )
        assert result is not None
        # Title appears both in the mission line and as the meeting
        # identity — the user sees it as the shape of the call.
        self.assertIn('Sprint 3 kickoff', result)
        # Description lands under an AGENDA header, verbatim, so the
        # model doesn't paraphrase the user's own scheduling text.
        self.assertIn('AGENDA', result)
        self.assertIn('Confirm the sprint goal', result)
        self.assertIn('Walk the drafted tasks', result)
        # Persona role stitched in — the meeting isn't role-blind.
        self.assertIn(self.agent.persona.role, result)
        # User's first name appears — the call is with someone,
        # not just abstract.
        self.assertIn('Tobi', result)

    def test_falls_back_gracefully_when_description_missing(self) -> None:
        # Title present, description empty — the builder still fires
        # but hands the model a note about the missing agenda so it
        # asks the user rather than inventing one.
        call = _seed_call(
            self.user, self.project,
            agenda={'title': 'Quick sync', 'description': ''},
        )
        ctx = AgentContext(
            user=self.user, project=self.project,
            channel=Channel.VOICE, call_id=str(call.id),
        )
        result = MeetingPromptBuilder().build(
            ctx=ctx, persona=self.agent.persona,
        )
        assert result is not None
        self.assertIn('Quick sync', result)
        self.assertIn('No detailed agenda was attached', result)

    def test_carries_walk_in_order_discipline(self) -> None:
        # The whole point of routing through the meeting builder is
        # the scripted-chat discipline. Lock the concrete rules in
        # so a future refactor that drops them fails loudly.
        call = _seed_call(
            self.user, self.project,
            agenda={'title': 'X', 'description': 'walk this'},
        )
        ctx = AgentContext(
            user=self.user, project=self.project,
            channel=Channel.VOICE, call_id=str(call.id),
        )
        result = MeetingPromptBuilder().build(
            ctx=ctx, persona=self.agent.persona,
        )
        assert result is not None
        self.assertIn('HOW TO RUN THIS MEETING', result)
        # Walk in order, no improvisation.
        self.assertIn('Walk the agenda in order', result)
        # One question per turn — the anti-drift rule from
        # `VoiceFloor._FOCUS`, restated at the meeting-specific
        # layer so the model sees it twice on the same turn.
        self.assertIn('One question per turn', result)
        # Anti-loop rule.
        self.assertIn('mine new questions', result)


class MeetingPromptBuilderPrefetchTests(TestCase):
    """`ctx.call` is the pre-fetched fast path. When the caller
    threads it in (voice session bootstrap always does), the builder
    reads it directly and skips the DB lookup — the `call_id`
    lookup stays as a backstop so legacy callers keep working."""

    def setUp(self) -> None:
        self.user = _seed_user()
        self.project = _seed_project(self.user)
        self.agent = StudioAgent()

    def test_uses_prefetched_call_without_db_query(self) -> None:
        call = _seed_call(
            self.user, self.project,
            agenda={'title': 'Prefetched', 'description': 'Some plan'},
        )
        ctx = AgentContext(
            user=self.user, project=self.project,
            channel=Channel.VOICE,
            # Intentionally no `call_id` — only the prefetched
            # `call` object. Builder must read it directly.
            call=call,
        )
        with self.assertNumQueries(0):
            result = MeetingPromptBuilder().build(
                ctx=ctx, persona=self.agent.persona,
            )
        assert result is not None
        self.assertIn('Prefetched', result)

    def test_falls_back_to_call_id_lookup_when_prefetch_missing(
        self,
    ) -> None:
        # Legacy backstop: caller only threads `call_id`. Builder
        # falls back to a single indexed PK lookup so older code
        # paths + tests keep working.
        call = _seed_call(
            self.user, self.project,
            agenda={'title': 'Fallback', 'description': ''},
        )
        ctx = AgentContext(
            user=self.user, project=self.project,
            channel=Channel.VOICE, call_id=str(call.id),
        )
        result = MeetingPromptBuilder().build(
            ctx=ctx, persona=self.agent.persona,
        )
        assert result is not None
        self.assertIn('Fallback', result)


class BaseAgentMeetingRoutingTests(TestCase):
    """Voice mode's default routing: meeting-shape calls override the
    generic 1:1 framing."""

    def setUp(self) -> None:
        self.user = _seed_user()
        self.project = _seed_project(self.user)
        self.agent = StudioAgent()

    def test_default_voice_role_prompt_used_when_no_meeting(self) -> None:
        # No call_id → falls back to the generic "you are the {role}
        # on this team" framing. This is the ad-hoc 1:1 path.
        ctx = AgentContext(
            user=self.user, project=self.project, channel=Channel.VOICE,
        )
        result = self.agent.build_voice_role_prompt(ctx)
        # Default framing includes the "voice call with {first}"
        # phrase; meeting builder would say "scheduled voice meeting".
        self.assertIn('1:1 voice call', result)
        self.assertNotIn('scheduled voice meeting', result)

    def test_meeting_prompt_used_when_agenda_present(self) -> None:
        call = _seed_call(
            self.user, self.project,
            agenda={
                'title': 'Retro for Sprint 2',
                'description': 'What worked, what did not, one thing to try.',
            },
        )
        ctx = AgentContext(
            user=self.user, project=self.project,
            channel=Channel.VOICE, call_id=str(call.id),
        )
        result = self.agent.build_voice_role_prompt(ctx)
        # Meeting builder took over — no generic "1:1 voice call"
        # framing anywhere.
        self.assertIn('scheduled voice meeting', result)
        self.assertIn('Retro for Sprint 2', result)
        self.assertNotIn('1:1 voice call', result)
