"""`CurrentTimeSection` — agents see real-world date/time on every turn."""

from __future__ import annotations

from datetime import datetime
from unittest import mock

from django.test import TestCase

from apps.projects.models import Project
from apps.users.models import CustomUser

from studio.agent import StudioAgent
from apps.ai.framework.context import AgentContext
from apps.ai.framework.prompt_sections import CurrentTimeSection


def _ctx(timezone_name: str = '') -> AgentContext:
    user = CustomUser.objects.create_user(
        email='clock@x.io', password='x', first_name='Test',
    )
    if timezone_name:
        user.timezone = timezone_name
        user.save()
    project = Project.objects.create(
        user=user, name='Lendkit', archetype='startup-senior',
        specialization='fullstack', setup_path='new',
    )
    from apps.ai.models import AgentRun, Conversation, ConversationKind
    convo = Conversation.objects.create(
        kind=ConversationKind.ONE_TO_ONE, project=project,
    )
    run = AgentRun.objects.create(conversation=convo, agent_slug='agent')
    return AgentContext(
        user=user, project=project, conversation=convo, run=run,
    )


class CurrentTimeRenderTests(TestCase):
    def _at(self, *args) -> str:
        from zoneinfo import ZoneInfo

        fixed = datetime(*args, tzinfo=ZoneInfo('UTC'))
        with mock.patch(
            'apps.ai.framework.prompt_sections.clock.timezone.now',
            return_value=fixed,
        ):
            return CurrentTimeSection().render(_ctx())

    def test_renders_block_header(self) -> None:
        self.assertIn('CURRENT TIME', CurrentTimeSection().render(_ctx()))

    def test_includes_utc_line(self) -> None:
        rendered = CurrentTimeSection().render(_ctx())
        self.assertIn('UTC', rendered)

    def test_defaults_to_utc_when_user_timezone_blank(self) -> None:
        rendered = CurrentTimeSection().render(_ctx(timezone_name=''))
        self.assertIn('(UTC)', rendered)

    def test_uses_user_timezone_when_set(self) -> None:
        rendered = CurrentTimeSection().render(_ctx(timezone_name='Africa/Lagos'))
        self.assertIn('(Africa/Lagos)', rendered)

    def test_falls_back_to_utc_on_bogus_timezone(self) -> None:
        rendered = CurrentTimeSection().render(_ctx(timezone_name='bogus/zone'))
        self.assertIn('(UTC)', rendered)

    def test_reflects_actual_current_time(self) -> None:
        rendered = self._at(2026, 6, 8, 14, 30)
        self.assertIn('2026-06-08 14:30', rendered)
        self.assertIn('Monday, June 08, 2026', rendered)


class CurrentTimeCacheStabilityTests(TestCase):
    """The block sits in the cached system prompt, and prompt caching
    is a strict prefix match — so a value that moves every minute
    invalidates the prompt and all history behind it on every turn."""

    def setUp(self) -> None:
        # One context per test: `_ctx` creates a user with a fixed
        # email, so building it twice in a test collides.
        self.ctx = _ctx()

    def _at(self, *args) -> str:
        from zoneinfo import ZoneInfo

        fixed = datetime(*args, tzinfo=ZoneInfo('UTC'))
        with mock.patch(
            'apps.ai.framework.prompt_sections.clock.timezone.now',
            return_value=fixed,
        ):
            return CurrentTimeSection().render(self.ctx)

    def test_should_be_identical_within_a_bucket(self) -> None:
        # The property the caching depends on.
        first = self._at(2026, 6, 8, 14, 30, 10)
        second = self._at(2026, 6, 8, 14, 34, 59)
        self.assertEqual(first, second)

    def test_should_change_between_buckets(self) -> None:
        # Still tracks real time — it is quantised, not frozen.
        self.assertNotEqual(
            self._at(2026, 6, 8, 14, 34),
            self._at(2026, 6, 8, 14, 35),
        )

    def test_should_floor_rather_than_round(self) -> None:
        # Never reports a time that has not happened yet.
        self.assertIn('14:30', self._at(2026, 6, 8, 14, 34))

    def test_should_say_it_is_approximate(self) -> None:
        # An agent asked the exact time needs to know not to trust the
        # minutes it was given.
        self.assertIn('minutes', self._at(2026, 6, 8, 14, 30))


class CurrentTimeWiredIntoAgentTests(TestCase):
    def test_em_agent_system_prompt_includes_time(self) -> None:
        prompt = StudioAgent().build_system_prompt(_ctx())
        self.assertIn('CURRENT TIME', prompt)
