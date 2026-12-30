"""`FlowTesterCase` — a Flow project whose Test is automatic, with a reviewed ticket brought into it for the tester."""

from __future__ import annotations

from unittest import mock

from django.core.cache import cache

from apps.ai.team_duties import TeamDuties
from apps.sprints.flow.__tests__._flow_case import FlowCase
from apps.sprints.flow.lifecycle.rules.checks_passed import ChecksPassed
from apps.sprints.flow.lifecycle.stages.on_test.actions import RunTestAgent
from apps.sprints.models import (
    FlowActionRun,
    FlowSettings,
    QaCase,
    QaCaseResult,
    TaskMessage,
    TaskRun,
    TaskRunState,
    TaskStatus,
)
from apps.sprints.models.task_run import LIVE_RUN_STATES
from apps.sprints.services.checks.qa_checklist_service import QaChecklistService
from apps.sprints.services.chats.task_message_service import TaskMessageService
from apps.sprints.services.runs.task_run_service import TaskRunService
from apps.sprints.services.tasks.task_service import TaskService


class FlowTesterCase(FlowCase):
    def setUp(self) -> None:
        super().setUp()
        for patch in (
            mock.patch.object(TaskRunService, 'dispatch'),
            mock.patch.object(TaskMessageService, 'require_credit'),
            # The ticket comes into Test reviewed: Review's own checks are tested with its stage.
            mock.patch.object(ChecksPassed, 'check'),
        ):
            patch.start()
            self.addCleanup(patch.stop)
        cache.clear()
        self.settings = FlowSettings.objects.create(project=self.project, automatic_stages=[TaskStatus.TEST])
        self.tester = TeamDuties.tester_slug()

    def tested(self, *, cases: int = 2):
        task = self.ticket(TaskStatus.BUILD)
        for index in range(cases):
            QaCase.objects.create(task=task, title=f'Case {index + 1}', position=index)
        self.move(task, TaskStatus.TEST)
        return task

    def move(self, task, status) -> None:
        with self.captureOnCommitCallbacks(execute=True):
            TaskService().set_task_status(actor=self.actor, task=task, status=status)

    def live_turn(self, task) -> TaskRun:
        return TaskRun.objects.filter(session__tickets__task=task, state__in=LIVE_RUN_STATES).latest('created_at')

    def end_turn(self, task) -> None:
        turn = self.live_turn(task)
        with self.captureOnCommitCallbacks(execute=True):
            TaskRunService().mark(turn, TaskRunState.SUCCEEDED)

    def mark_all(self, task, result=QaCaseResult.PASSED) -> None:
        for case in QaChecklistService().cases(task):
            QaChecklistService().mark(case, result=result, note='It broke.', agent_slug=self.tester)

    def runs_of_tester(self, task):
        return task.flow_action_runs.filter(action=RunTestAgent.__name__).order_by('created_at')

    def run_of(self, task) -> FlowActionRun:
        return self.runs_of_tester(task).last()

    def last_message(self, task) -> TaskMessage:
        return TaskMessage.objects.filter(session__tickets__task=task).latest('created_at')

    def last_brief(self, task) -> str:
        return self.last_message(task).body
