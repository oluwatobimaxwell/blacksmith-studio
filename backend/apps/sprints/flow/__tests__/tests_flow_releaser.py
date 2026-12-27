"""Automatic Deploy: the releaser merges the ticket's pull request in place of its owner, or sends the ticket back to
Build, or hands it to its owner, a few rounds at most."""

from __future__ import annotations

from unittest import mock

from django.core.cache import cache

from apps.sprints.flow.__tests__._flow_case import FlowCase
from apps.sprints.flow.lifecycle.stages.on_deploy.actions import ReleaseTicket
from apps.sprints.flow.lifecycle.stages.on_deploy.releaser_brief import ReleaserBrief
from apps.sprints.flow.lifecycle.stages.on_deploy.rules import ChecksPassed
from apps.sprints.models import (
    FlowActionRun,
    FlowActionRunStatus,
    FlowSettings,
    TaskMessage,
    TaskRun,
    TaskRunState,
    TaskStatus,
)
from apps.sprints.models.task_run import LIVE_RUN_STATES
from apps.sprints.services.chats.task_message_service import TaskMessageService
from apps.sprints.services.runs.task_run_service import TaskRunService
from apps.sprints.services.tasks.task_service import TaskService


class FlowReleaserTests(FlowCase):
    def setUp(self) -> None:
        super().setUp()
        for patch in (
            mock.patch.object(TaskRunService, 'dispatch'),
            mock.patch.object(TaskMessageService, 'require_credit'),
            mock.patch.object(ChecksPassed, 'check'),
        ):
            patch.start()
            self.addCleanup(patch.stop)
        cache.clear()
        self.settings = FlowSettings.objects.create(project=self.project, automatic_stages=[TaskStatus.DEPLOY])

    def deploying(self):
        task = self.ticket(TaskStatus.TEST)
        self.move(task, TaskStatus.DEPLOY)
        return task

    def move(self, task, status, **options) -> None:
        with self.captureOnCommitCallbacks(execute=True):
            TaskService().set_task_status(actor=self.actor, task=task, status=status, **options)

    def end_turn(self, task) -> None:
        turn = TaskRun.objects.filter(session__tickets__task=task, state__in=LIVE_RUN_STATES).latest('created_at')
        with self.captureOnCommitCallbacks(execute=True):
            TaskRunService().mark(turn, TaskRunState.SUCCEEDED)

    def run_of(self, task) -> FlowActionRun:
        return task.flow_action_runs.filter(action='ReleaseTicket').latest('created_at')

    def last_brief(self, task) -> str:
        return TaskMessage.objects.filter(session__tickets__task=task).latest('created_at').body

    def test_should_ask_the_releaser_to_merge_in_place_of_the_owner(self) -> None:
        task = self.deploying()

        self.assertEqual(self.run_of(task).status, FlowActionRunStatus.RUNNING)
        self.assertIn('merge_pull_request', self.last_brief(task))
        self.assertFalse(task.flow_action_runs.filter(action='AskMergeApproval').exists())

    def test_should_finish_once_the_pull_request_merged(self) -> None:
        task = self.deploying()

        self.move(task, TaskStatus.DONE, force=True)

        run = self.run_of(task)
        self.assertEqual(
            (run.status, run.message), (FlowActionRunStatus.DONE, 'The releaser merged the pull request.'),
        )

    def test_should_finish_when_the_releaser_sends_the_ticket_back_to_build(self) -> None:
        task = self.deploying()

        self.move(task, TaskStatus.BUILD)

        self.assertEqual(self.run_of(task).message, 'The releaser sent the ticket back to Build.')

    def test_should_fail_when_the_releaser_stops_with_the_ticket_in_deploy(self) -> None:
        task = self.deploying()

        self.end_turn(task)

        run = self.run_of(task)
        self.assertEqual(run.status, FlowActionRunStatus.FAILED)
        self.assertIn('stopped without merging', run.message)

    def test_should_ask_for_a_hand_back_rather_than_build_on_the_last_round(self) -> None:
        task = self.ticket(TaskStatus.DEPLOY)

        brief = ReleaserBrief(task, round_=ReleaseTicket.MOST_ROUNDS, most=ReleaseTicket.MOST_ROUNDS).text()

        self.assertIn('this is the last round, so hand the ticket to its owner', brief)
        self.assertNotIn('set_task_status', brief)

    def test_should_ask_the_owner_to_merge_when_deploy_is_not_automatic(self) -> None:
        self.settings.automatic_stages = []
        self.settings.save()

        task = self.deploying()

        self.assertTrue(task.flow_action_runs.filter(action='AskMergeApproval').exists())
        self.assertFalse(task.flow_action_runs.filter(action='ReleaseTicket').exists())
