"""Automatic pulling: on a Flow project that switched it on, Build is filled from the top of Specs as room opens."""

from __future__ import annotations

from unittest import mock

from apps.ai.agent_slugs import AgentSlug
from apps.sprints.flow.__tests__._flow_case import FlowCase
from apps.sprints.flow.services import FlowAutoPull, FlowNextBuild, FlowSettingsService
from apps.sprints.models import FlowSettings, SessionTicket, Task, TaskStatus
from apps.sprints.services.chats.task_message_service import TaskMessageService
from apps.sprints.services.runs.task_run_service import TaskRunService


class FlowAutoPullTests(FlowCase):
    def setUp(self) -> None:
        super().setUp()
        self.people(1)
        type(self.project).objects.filter(pk=self.project.pk).update(ai_teammates_enabled=True)
        self.project.refresh_from_db()
        FlowSettings.objects.create(project=self.project, build_limit=1, auto_pull=True)

    def pull(self) -> int:
        with mock.patch.object(TaskRunService, 'dispatch'), mock.patch.object(TaskMessageService, 'require_credit'):
            return FlowAutoPull().run(self.project)

    def test_should_pull_the_top_ready_ticket_until_build_is_full(self) -> None:
        first = self.ticket(assignee_agent_slug=AgentSlug.RAVI, order=1)
        second = self.ticket(assignee_agent_slug=AgentSlug.RAVI, order=2)

        self.assertEqual(self.pull(), 1)

        first.refresh_from_db()
        second.refresh_from_db()
        self.assertEqual((first.status, second.status), (TaskStatus.BUILD, TaskStatus.SPECS))
        self.assertTrue(SessionTicket.objects.filter(task=first).exists())

    def test_should_pass_over_a_ticket_not_ready_for_build(self) -> None:
        unapproved = self.ticket(approved=False, order=1)
        blocked = self.ticket(order=2)
        Task.objects.filter(pk=blocked.pk).update(blocked_at=blocked.created_at)
        ready = self.ticket(assignee_agent_slug=AgentSlug.RAVI, order=3)

        self.assertEqual(FlowNextBuild().next(self.project), ready)
        self.pull()

        unapproved.refresh_from_db()
        self.assertEqual(unapproved.status, TaskStatus.SPECS)

    def test_should_pull_nothing_when_the_project_has_it_switched_off(self) -> None:
        FlowSettings.objects.filter(project=self.project).update(auto_pull=False)
        ticket = self.ticket(assignee_agent_slug=AgentSlug.RAVI)

        self.assertEqual(self.pull(), 0)
        ticket.refresh_from_db()
        self.assertEqual(ticket.status, TaskStatus.SPECS)

    def test_should_ask_for_a_pull_once_a_ticket_moves_or_the_settings_change(self) -> None:
        from apps.sprints.services import TaskService

        planned = self.ticket(TaskStatus.PLAN)
        with mock.patch('apps.sprints.tasks.flow_auto_pull.delay') as delay:
            with self.captureOnCommitCallbacks(execute=True):
                TaskService().set_task_status(actor=self.actor, task=planned, status=TaskStatus.SPECS)
            with self.captureOnCommitCallbacks(execute=True):
                FlowSettingsService().update(user=self.owner, project=self.project, build_limit=2)

        self.assertEqual(delay.call_count, 2)
        delay.assert_called_with(str(self.project.pk))

    def test_should_not_hand_over_a_ticket_another_pull_took_first(self) -> None:
        taken = self.ticket(assignee_agent_slug=AgentSlug.RAVI, order=1)
        Task.objects.filter(pk=taken.pk).update(status=TaskStatus.BUILD)

        with mock.patch.object(FlowNextBuild, 'next', side_effect=[taken, None]):
            pulled = self.pull()

        self.assertEqual(pulled, 0)
        self.assertFalse(SessionTicket.objects.filter(task=taken).exists())
