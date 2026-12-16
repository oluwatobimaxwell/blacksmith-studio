"""Blacksmith Studio with no named teammates: its own agent does, and signs, what one would."""

from __future__ import annotations

from unittest.mock import patch

from django.test import TestCase

from apps.ai.agent_registry import agent_registry
from apps.ai.agent_slugs import AgentSlug
from apps.ai.models import AgentRun
from apps.ai.services.default_channels import JUNIOR_IC_CHANNELS, seed_default_channels
from apps.ai.team_duties import TeamDuties, TeamDuty
from apps.ai.utils.agent_identity import duty_holder_name
from apps.projects.models import ProjectMode
from apps.sprints.__tests__.factories import make_project, make_sprint, make_task, make_user
from apps.sprints.services.actor import ActorContext
from apps.sprints.services.chats.session_kinds import SessionKinds
from apps.sprints.services.tasks.task_service import TaskService
from apps.sprints.utils.enums import ProjectSessionKind
from apps.standups.services.summary.summarizer import DeveloperActivitySummarizer


class StudioAloneTests(TestCase):
    def setUp(self) -> None:
        alone = patch.object(agent_registry, '_team', {})
        alone.start()
        self.addCleanup(alone.stop)

    def test_should_give_every_duty_to_studios_agent(self) -> None:
        for duty in TeamDuty:
            with self.subTest(duty=duty):
                self.assertEqual(TeamDuties.slug_for(duty), AgentSlug.AGENT)
                self.assertEqual(duty_holder_name(duty), 'Agent')

    def test_should_start_every_kind_of_chat_with_studios_agent(self) -> None:
        for kind in ProjectSessionKind:
            with self.subTest(kind=kind):
                self.assertEqual(SessionKinds.of(kind).teammate, AgentSlug.AGENT)

    def test_should_sign_daily_updates_as_studios_agent(self) -> None:
        self.assertEqual(DeveloperActivitySummarizer().agent_slug, AgentSlug.AGENT)

    def test_should_put_studios_agent_in_every_channel_of_a_new_project(self) -> None:
        user = make_user()

        seed_default_channels(project=make_project(user), user=user)

        agents = list(AgentRun.objects.values_list('agent_slug', flat=True))
        self.assertEqual(agents, [AgentSlug.AGENT] * len(JUNIOR_IC_CHANNELS))

    def test_should_put_studios_agent_on_a_ticket_when_nobody_is_named(self) -> None:
        user = make_user()
        project = make_project(user)
        project.mode = ProjectMode.PROFESSIONAL
        project.ai_teammates_enabled = True
        project.save(update_fields=['mode', 'ai_teammates_enabled'])
        task = make_task(make_sprint(project))

        TaskService().assign_teammate(actor=ActorContext(user=user), task=task, agent_slug=None)

        task.refresh_from_db()
        self.assertEqual(task.assignee_agent_slug, AgentSlug.AGENT)
