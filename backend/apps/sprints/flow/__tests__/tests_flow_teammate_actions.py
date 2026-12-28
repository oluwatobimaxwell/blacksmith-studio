"""Build's and Test's real actions: entering Build starts the ticket's teammate and its run waits for the turn to end;
a ticket sent back hands its findings to its chat; ending the work stops the teammate; entering Test queues one review
per pull request head."""

from __future__ import annotations

from datetime import timedelta
from unittest import mock

from django.core.cache import cache
from django.utils import timezone

from apps.ai.agent_registry import agent_registry
from apps.github.models import PullRequest
from apps.sprints.flow.__tests__._flow_case import FlowCase
from apps.sprints.flow.lifecycle.actions.action_refused import ActionRefused
from apps.sprints.flow.lifecycle.actions.flow_agent_runs import FlowAgentRuns
from apps.sprints.flow.lifecycle.moves.flow_move import FlowMove
from apps.sprints.flow.lifecycle.moves.flow_step import FlowStep
from apps.sprints.flow.lifecycle.stages.common.actions import StopTeammate
from apps.sprints.flow.lifecycle.stages.on_build.actions import HandBackFindings
from apps.sprints.flow.lifecycle.stages.on_review.actions import QueueReview
from apps.sprints.flow.lifecycle.stages.stage_registry import StageRegistry
from apps.sprints.models import (
    FlowActionRun,
    Task,
    FlowActionRunStatus,
    ProjectSession,
    SessionTicket,
    TaskRun,
    TaskRunState,
    TaskStatus,
)
from apps.sprints.services.chats.task_message_service import TaskMessageService
from apps.sprints.services.exceptions import TaskMutationError
from apps.sprints.services.runs.task_run_service import TaskRunService
from apps.sprints.services.tasks.stage_routes.flow_stage_route import FlowStageRoute
from apps.sprints.services.tasks.task_service import TaskService
from apps.sprints.utils.enums import ProjectSessionKind, TaskRunKind


class FlowTeammateActionsTests(FlowCase):
    def setUp(self) -> None:
        super().setUp()
        self.teammate = next(iter(agent_registry.teammates))
        type(self.project).objects.filter(pk=self.project.pk).update(ai_teammates_enabled=True)
        self.project.refresh_from_db()
        for patch in (
            mock.patch.object(TaskRunService, 'dispatch'),
            mock.patch.object(TaskMessageService, 'require_credit'),
        ):
            patch.start()
            self.addCleanup(patch.stop)
        cache.clear()

    def move(self, task, status: str, **options) -> None:
        with self.captureOnCommitCallbacks(execute=True):
            TaskService().set_task_status(actor=self.actor, task=task, status=status, **options)

    def run_of(self, task, action: str) -> FlowActionRun:
        return task.flow_action_runs.get(action=action)

    def chat_on(self, task) -> ProjectSession:
        chat = ProjectSession.objects.create(
            project=self.project, user=self.owner, kind=ProjectSessionKind.AGENT, agent_slug=self.teammate
        )
        SessionTicket.objects.create(session=chat, task=task)
        return chat

    def end_turn(self, chat, state: str = TaskRunState.SUCCEEDED) -> None:
        turn = TaskRun.objects.filter(session=chat).latest('created_at')
        with self.captureOnCommitCallbacks(execute=True):
            TaskRunService().mark(turn, state, message='' if state == TaskRunState.SUCCEEDED else 'It broke.')

    def test_should_start_the_teammate_as_a_ticket_enters_build_and_finish_as_its_turn_ends(self) -> None:
        task = self.ticket(assignee_agent_slug=self.teammate)

        self.move(task, TaskStatus.BUILD)

        run = self.run_of(task, 'StartTeammate')
        self.assertEqual(run.status, FlowActionRunStatus.RUNNING)
        self.assertTrue(SessionTicket.objects.filter(session=run.chat, task=task).exists())
        self.end_turn(run.chat)
        run.refresh_from_db()
        self.assertEqual(run.status, FlowActionRunStatus.DONE)

    def test_should_finish_starting_the_teammate_once_it_replies_with_its_session_still_open(self) -> None:
        from apps.sprints.models.run_phase import RunPhase

        task = self.ticket(assignee_agent_slug=self.teammate)
        self.move(task, TaskStatus.BUILD)
        run = self.run_of(task, 'StartTeammate')
        turn = TaskRun.objects.filter(session=run.chat).latest('created_at')

        with self.captureOnCommitCallbacks(execute=True):
            TaskRunService().mark(turn, TaskRunState.RUNNING, phase=RunPhase.READY)

        run.refresh_from_db()
        turn.refresh_from_db()
        self.assertEqual((run.status, turn.state), (FlowActionRunStatus.DONE, TaskRunState.RUNNING))

    def test_should_fail_with_the_turns_message_when_the_turn_fails(self) -> None:
        task = self.ticket(assignee_agent_slug=self.teammate)
        self.move(task, TaskStatus.BUILD)
        run = self.run_of(task, 'StartTeammate')

        self.end_turn(run.chat, TaskRunState.FAILED)

        run.refresh_from_db()
        self.assertEqual((run.status, run.message), (FlowActionRunStatus.FAILED, 'It broke.'))

    def test_should_wait_on_a_turn_already_under_way_and_start_no_other(self) -> None:
        task = self.ticket(assignee_agent_slug=self.teammate)
        chat = self.chat_on(task)
        TaskRunService().queue(chat, TaskRunKind.TURN, agent_slug=self.teammate)

        self.move(task, TaskStatus.BUILD)

        self.assertEqual(self.run_of(task, 'StartTeammate').chat, chat)
        self.assertEqual(ProjectSession.objects.filter(tickets__task=task).count(), 1)

    def test_should_send_a_ticket_back_to_specs_when_its_teammate_cannot_start(self) -> None:
        task = self.ticket(assignee_agent_slug=self.teammate)

        with mock.patch(
            'apps.sprints.services.chats.task_to_chat.TaskToChat.hand_over',
            side_effect=TaskMutationError('No credit left.'),
        ):
            self.move(task, TaskStatus.BUILD)

        run = self.run_of(task, 'StartTeammate')
        task.refresh_from_db()
        self.assertEqual((run.status, task.status), (FlowActionRunStatus.FAILED, TaskStatus.SPECS))
        self.assertEqual(run.message, 'The teammate could not start: No credit left. The ticket went back to Specs.')

    def test_should_hand_findings_back_to_the_ticket_chat_when_sent_back(self) -> None:
        task = self.ticket(TaskStatus.TEST, assignee_agent_slug=self.teammate)
        chat = self.chat_on(task)

        self.move(task, TaskStatus.BUILD, force=True)

        handed = self.run_of(task, 'HandBackFindings')
        self.assertEqual((handed.status, handed.chat), (FlowActionRunStatus.RUNNING, chat))
        self.assertEqual(TaskRun.objects.filter(session=chat).count(), 1)
        # The findings are its teammate's brief: it is not started on the ticket again.
        self.assertFalse(task.flow_action_runs.filter(action='StartTeammate').exists())

    def test_should_start_the_teammate_on_a_ticket_sent_back_with_no_chat(self) -> None:
        task = self.ticket(TaskStatus.TEST, assignee_agent_slug=self.teammate)

        self.move(task, TaskStatus.BUILD, force=True)

        handed = self.run_of(task, 'HandBackFindings')
        self.assertEqual(handed.status, FlowActionRunStatus.RUNNING)
        self.assertEqual(handed.chat.user, task.assignee_user)

    def test_should_hand_findings_to_the_owners_chat_not_a_former_owners(self) -> None:
        task = self.ticket(TaskStatus.TEST, assignee_agent_slug=self.teammate)
        former = self.chat_on(task)
        type(former).objects.filter(pk=former.pk).update(user=self.people(2)[1])

        self.move(task, TaskStatus.BUILD, force=True)

        handed = self.run_of(task, 'HandBackFindings')
        self.assertNotEqual(handed.chat, former)
        self.assertFalse(TaskRun.objects.filter(session=former).exists())

    def test_should_stop_the_teammate_without_waiting_for_the_agent_it_stops(self) -> None:
        task = self.ticket(TaskStatus.TEST, assignee_agent_slug=self.teammate)
        chat = self.chat_on(task)
        self.move(task, TaskStatus.BUILD, force=True)
        self.assertEqual(self.run_of(task, 'HandBackFindings').status, FlowActionRunStatus.RUNNING)
        # A turn-taking run held behind the waiting one, queued before the cancel.
        self.queued_start(task, TaskStatus.REVIEW)

        self.move(task, TaskStatus.CANCELLED, force=True)

        self.assertEqual(self.run_of(task, 'StopTeammate').status, FlowActionRunStatus.DONE)
        self.assertTrue(TaskRun.objects.filter(session=chat).exists())

    def test_should_skip_a_held_start_once_the_ticket_left_and_came_back(self) -> None:
        task = self.ticket(TaskStatus.SPECS, assignee_agent_slug=self.teammate)
        first = self.queued_start(task, TaskStatus.SPECS)
        self.queued_start(task, TaskStatus.REVIEW)
        Task.objects.filter(pk=task.pk).update(status=TaskStatus.BUILD)

        self.assertIn('came back', first.left_stage())

    def test_should_end_the_teammates_open_session_before_handing_findings_back(self) -> None:
        from apps.sprints.models.run_phase import RunPhase

        task = self.ticket(TaskStatus.TEST, assignee_agent_slug=self.teammate)
        chat = self.chat_on(task)
        open_session = TaskRunService().queue(chat, TaskRunKind.TURN, agent_slug=self.teammate)
        TaskRun.objects.filter(pk=open_session.pk).update(state=TaskRunState.RUNNING, phase=RunPhase.READY)

        self.move(task, TaskStatus.BUILD, force=True)

        handed = self.run_of(task, 'HandBackFindings')
        open_session.refresh_from_db()
        self.assertIsNotNone(open_session.end_asked_at)
        self.assertEqual(
            (handed.status, handed.turn_id, handed.waits_out), (FlowActionRunStatus.RUNNING, open_session.pk, True)
        )

        self.end_turn(chat, TaskRunState.CANCELLED)

        handed.refresh_from_db()
        turn = TaskRun.objects.filter(session=chat).exclude(pk=open_session.pk).get()
        self.assertEqual(
            (handed.status, handed.turn_id, handed.waits_out), (FlowActionRunStatus.RUNNING, turn.pk, False)
        )

    def test_should_hand_back_only_to_work_sent_back(self) -> None:
        task = self.ticket(assignee_agent_slug=self.teammate)
        move = FlowMove(task, self.actor)

        self.assertTrue(HandBackFindings().applies(FlowStep(move, TaskStatus.DEPLOY, TaskStatus.BUILD)))
        self.assertFalse(HandBackFindings().applies(FlowStep(move, TaskStatus.SPECS, TaskStatus.BUILD)))

    def test_should_stop_the_teammate_when_the_work_ends_but_not_on_the_way_to_test(self) -> None:
        task = self.ticket(TaskStatus.BUILD, assignee_agent_slug=self.teammate)
        chat = self.chat_on(task)
        turn = TaskRunService().queue(chat, TaskRunKind.TURN, agent_slug=self.teammate)
        move = FlowMove(task, self.actor)

        self.assertFalse(StopTeammate().applies(FlowStep(move, TaskStatus.SPECS, TaskStatus.PLAN)))
        with self.captureOnCommitCallbacks(execute=True):
            StopTeammate().run(FlowStep(move, TaskStatus.BUILD, TaskStatus.SPECS))

        turn.refresh_from_db()
        self.assertEqual(turn.state, TaskRunState.CANCELLED)
        on_to_test = [*StageRegistry.of(TaskStatus.BUILD).leaving, *StageRegistry.of(TaskStatus.TEST).entering]
        self.assertNotIn(StopTeammate, on_to_test)

    @staticmethod
    def queued_start(task, from_status: str) -> FlowActionRun:
        """Build's `StartTeammate` queued for `task`, moved in from `from_status`."""
        return FlowActionRun.objects.create(
            task=task,
            moment='entered',
            from_status=from_status,
            to_status=TaskStatus.BUILD,
            action='StartTeammate',
            kind='agent',
            summary='Start.',
        )

    def with_pr(self, task, number: int = 7) -> PullRequest:
        task.github_pr_number = number
        task.save(update_fields=['github_pr_number'])
        return PullRequest.objects.create(
            project=self.project,
            task=task,
            pr_number=number,
            repo_full_name='acme/atlas',
            head_branch='t',
            head_sha='a' * 40,
        )

    def test_should_queue_one_review_per_pull_request_head(self) -> None:
        first, second = self.ticket(TaskStatus.BUILD), self.ticket(TaskStatus.BUILD)
        self.with_pr(first)
        second.github_pr_number = 7
        second.save(update_fields=['github_pr_number'])

        with (
            mock.patch('apps.github.services.code_review.ReviewPlan.allows', return_value=True),
            mock.patch('apps.github.services.code_review.ReviewDispatch.review') as review,
        ):
            said = [
                QueueReview().run(FlowStep(FlowMove(task, self.actor), TaskStatus.BUILD, TaskStatus.TEST))
                for task in (first, second)
            ]

        review.assert_called_once_with(first)
        self.assertEqual(said[1].message, 'Its pull request was already sent for review at this commit.')

    def test_should_move_a_ticket_on_when_its_head_was_reviewed_already(self) -> None:
        task = self.ticket(TaskStatus.REVIEW)
        self.with_pr(task)

        with (
            mock.patch('apps.github.services.code_review.ReviewPlan.allows', return_value=True),
            mock.patch('apps.sprints.flow.lifecycle.work.review_once.ReviewOnce.claim', return_value=False),
            mock.patch.object(FlowStageRoute, 'check_stage', return_value=TaskStatus.TEST),
            mock.patch('apps.github.services.code_review.ReviewDispatch.review') as review,
        ):
            QueueReview().run(FlowStep(FlowMove(task, self.actor), TaskStatus.BUILD, TaskStatus.REVIEW))

        review.assert_not_called()
        task.refresh_from_db()
        self.assertEqual(task.status, TaskStatus.TEST)

    def test_should_refuse_a_review_with_no_pull_request(self) -> None:
        task = self.ticket(TaskStatus.BUILD)

        with mock.patch('apps.github.services.code_review.ReviewPlan.allows', return_value=True):
            with self.assertRaises(ActionRefused):
                QueueReview().run(FlowStep(FlowMove(task, self.actor), TaskStatus.BUILD, TaskStatus.TEST))

    def test_should_leave_the_review_to_the_move_when_asked_from_build(self) -> None:
        task = self.ticket(TaskStatus.BUILD)

        with (
            mock.patch.object(TaskService, 'set_task_status') as moved,
            mock.patch('apps.github.services.code_review.ReviewDispatch.review') as review,
        ):
            TaskService().trigger_pr_review(actor=self.actor, task=task)

        moved.assert_called_once()
        review.assert_not_called()

    def test_should_settle_a_wait_whose_turn_ended_unseen(self) -> None:
        task = self.ticket(assignee_agent_slug=self.teammate)
        chat = self.chat_on(task)
        TaskRun.objects.create(
            session=chat, agent_slug=self.teammate, kind=TaskRunKind.TURN, state=TaskRunState.SUCCEEDED
        )
        run = FlowActionRun.objects.create(
            task=task,
            moment='entered',
            from_status=TaskStatus.SPECS,
            to_status=TaskStatus.BUILD,
            action='StartTeammate',
            kind='agent',
            summary='s',
            status=FlowActionRunStatus.RUNNING,
            chat=chat,
        )
        FlowActionRun.objects.filter(pk=run.pk).update(updated_at=timezone.now() - timedelta(minutes=10))

        self.assertEqual(FlowAgentRuns().settle_unseen(older_than=timezone.now() - timedelta(minutes=5)), 1)

        run.refresh_from_db()
        self.assertEqual(run.status, FlowActionRunStatus.DONE)
