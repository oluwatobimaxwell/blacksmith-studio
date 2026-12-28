"""Deploy's and Done's notices: entering Deploy tells the ticket's owner it is ready to merge, once per pull request
head; entering Done tells everyone on the project it shipped."""

from __future__ import annotations

from unittest import mock

from apps.github.models import PullRequest
from apps.notifications.enums import NotificationEvent
from apps.notifications.models import NotificationReceipt
from apps.sprints.flow.__tests__._flow_case import FlowCase
from apps.sprints.flow.lifecycle.actions.action_refused import ActionRefused
from apps.sprints.flow.lifecycle.moves.flow_move import FlowMove
from apps.sprints.flow.lifecycle.moves.flow_step import FlowStep
from apps.sprints.flow.lifecycle.stages.on_deploy.actions import AskMergeApproval
from apps.sprints.flow.lifecycle.stages.on_done.actions import AnnounceShipped
from apps.sprints.models import TaskStatus
from apps.sprints.services.tasks.stage_routes.flow_stage_route import FlowStageRoute


class FlowNoticeActionsTests(FlowCase):
    def setUp(self) -> None:
        super().setUp()
        self.stage = TaskStatus.DEPLOY
        patch = mock.patch.object(FlowStageRoute, 'check_stage', side_effect=lambda task: self.stage)
        patch.start()
        self.addCleanup(patch.stop)

    def step(self, task, source: str, target: str) -> FlowStep:
        return FlowStep(FlowMove(task, self.actor), source, target)

    def receipts(self, event: str):
        return NotificationReceipt.objects.filter(event_kind=event)

    def with_pr(self, task, head: str) -> None:
        task.github_pr_number = 9
        task.save(update_fields=['github_pr_number'])
        PullRequest.objects.update_or_create(
            project=self.project,
            pr_number=9,
            defaults={'task': task, 'repo_full_name': 'acme/atlas', 'head_branch': 't', 'head_sha': head},
        )

    def test_should_tell_the_owner_once_per_head_that_the_ticket_is_ready_to_merge(self) -> None:
        task = self.ticket(TaskStatus.DEPLOY)
        self.with_pr(task, 'a' * 40)

        with self.captureOnCommitCallbacks(execute=True):
            AskMergeApproval().run(self.step(task, TaskStatus.TEST, TaskStatus.DEPLOY))
            AskMergeApproval().run(self.step(task, TaskStatus.TEST, TaskStatus.DEPLOY))

        (receipt,) = self.receipts(NotificationEvent.FLOW_READY_TO_MERGE)
        self.assertEqual(receipt.user, self.owner)
        self.assertEqual(receipt.title, f'{task.code} {task.title} is ready to merge')
        self.assertIn(f'/tasks/{task.pk}', receipt.action_url)

        self.with_pr(task, 'b' * 40)
        with self.captureOnCommitCallbacks(execute=True):
            AskMergeApproval().run(self.step(task, TaskStatus.BUILD, TaskStatus.DEPLOY))
        self.assertEqual(self.receipts(NotificationEvent.FLOW_READY_TO_MERGE).count(), 2)

    def test_should_not_ask_about_a_ticket_that_left_deploy(self) -> None:
        task = self.ticket(TaskStatus.BUILD)

        said = AskMergeApproval().run(self.step(task, TaskStatus.TEST, TaskStatus.DEPLOY))

        self.assertIn('left Deploy', said.message)
        self.assertFalse(self.receipts(NotificationEvent.FLOW_READY_TO_MERGE).exists())

    def test_should_not_ask_once_its_checks_no_longer_pass(self) -> None:
        task = self.ticket(TaskStatus.DEPLOY)
        self.stage = TaskStatus.REVIEW

        said = AskMergeApproval().run(self.step(task, TaskStatus.TEST, TaskStatus.DEPLOY))

        self.assertIn('no longer pass', said.message)
        self.assertFalse(self.receipts(NotificationEvent.FLOW_READY_TO_MERGE).exists())

    def test_should_refuse_the_merge_ask_for_a_ticket_with_no_owner(self) -> None:
        task = self.ticket(TaskStatus.DEPLOY)
        type(task).objects.filter(pk=task.pk).update(assignee_user=None)
        task.refresh_from_db()

        with self.assertRaises(ActionRefused):
            AskMergeApproval().run(self.step(task, TaskStatus.TEST, TaskStatus.DEPLOY))

    def test_should_tell_everyone_on_the_project_that_the_ticket_shipped(self) -> None:
        people = self.people(3)
        task = self.ticket(TaskStatus.DONE)

        with self.captureOnCommitCallbacks(execute=True):
            AnnounceShipped().run(self.step(task, TaskStatus.DEPLOY, TaskStatus.DONE))

        told = set(self.receipts(NotificationEvent.FLOW_TICKET_SHIPPED).values_list('user', flat=True))
        self.assertEqual(told, {person.pk for person in people})

    def test_should_run_the_notices_as_a_ticket_reaches_deploy_and_done(self) -> None:
        task = self.ticket(TaskStatus.DEPLOY)

        with mock.patch.object(AnnounceShipped, 'run', wraps=AnnounceShipped().run) as shipped:
            with self.captureOnCommitCallbacks(execute=True):
                from apps.sprints.services.tasks.task_service import TaskService

                TaskService().set_task_status(actor=self.actor, task=task, status=TaskStatus.DONE, force=True)

        shipped.assert_called_once()
        self.assertTrue(task.flow_action_runs.filter(action='AnnounceShipped', status='done').exists())


class FlowGoalAndMaintainTests(FlowCase):
    def step(self, task, source: str, target: str) -> FlowStep:
        return FlowStep(FlowMove(task, self.actor), source, target)

    def test_should_ship_the_goal_once_its_last_ticket_is_done(self) -> None:
        from apps.sprints.flow.lifecycle.stages.on_done.actions import CloseGoal
        from apps.sprints.models import Goal, GoalState

        goal = Goal.objects.create(project=self.project, title='Checkout')
        first = self.ticket(TaskStatus.DONE, goal=goal)
        second = self.ticket(TaskStatus.DEPLOY, goal=goal)
        self.ticket(TaskStatus.CANCELLED, goal=goal)

        said = CloseGoal().run(self.step(first, TaskStatus.DEPLOY, TaskStatus.DONE))
        goal.refresh_from_db()
        self.assertEqual((goal.state, said.message), (GoalState.OPEN, 'The goal has 1 more ticket to finish.'))

        type(second).objects.filter(pk=second.pk).update(status=TaskStatus.DONE)
        said = CloseGoal().run(self.step(second, TaskStatus.DEPLOY, TaskStatus.DONE))
        goal.refresh_from_db()
        self.assertEqual(goal.state, GoalState.SHIPPED)
        self.assertIsNotNone(goal.closed_at)
        self.assertEqual(said.message, 'The goal "Checkout" shipped.')

    def test_should_tell_the_owner_to_triage_a_ticket_raised_into_maintain(self) -> None:
        from apps.sprints.flow.lifecycle.stages.on_maintain.actions import TellOwner

        task = self.ticket(TaskStatus.MAINTAIN)

        with self.captureOnCommitCallbacks(execute=True):
            TellOwner().run(self.step(task, TaskStatus.DONE, TaskStatus.MAINTAIN))

        (receipt,) = NotificationReceipt.objects.filter(event_kind=NotificationEvent.FLOW_TICKET_IN_MAINTAIN)
        self.assertEqual((receipt.user, receipt.title), (self.owner, f'{task.code} {task.title} needs triage'))

    def test_should_tell_everyone_when_a_ticket_in_maintain_has_no_owner(self) -> None:
        from apps.sprints.flow.lifecycle.stages.on_maintain.actions import TellOwner

        people = self.people(2)
        task = self.ticket(TaskStatus.MAINTAIN)
        type(task).objects.filter(pk=task.pk).update(assignee_user=None)
        task.refresh_from_db()

        with self.captureOnCommitCallbacks(execute=True):
            said = TellOwner().run(self.step(task, TaskStatus.DONE, TaskStatus.MAINTAIN))

        told = set(
            NotificationReceipt.objects.filter(event_kind=NotificationEvent.FLOW_TICKET_IN_MAINTAIN).values_list(
                'user', flat=True
            )
        )
        self.assertEqual(told, {person.pk for person in people})
        self.assertEqual(said.message, 'The ticket has no owner yet, so everyone on the project was told.')
