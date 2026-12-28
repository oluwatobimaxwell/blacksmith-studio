"""Automatic Plan and Specs: the reviewer reads the part the planning agent drafted in place of its owner, and approves
it, asks the planning agent for changes a few times at most, or hands the ticket back to its owner."""

from __future__ import annotations

from unittest import mock

from django.core.cache import cache

from apps.ai.team_duties import TeamDuties
from apps.notifications.enums import NotificationEvent
from apps.notifications.models import NotificationReceipt
from apps.sprints.flow.__tests__._flow_case import FlowCase
from apps.sprints.flow.services.drafts import FlowDraftApproval, FlowDraftWriter
from apps.sprints.flow.services.drafts.flow_draft_reviews import FlowDraftReviews
from apps.sprints.flow.services.flow_block import FlowBlock
from apps.sprints.models import (
    FlowActionRunStatus,
    FlowDraftPart,
    FlowSettings,
    TaskMessage,
    TaskRun,
    TaskRunState,
    TaskStatus,
)
from apps.sprints.models.task_run import LIVE_RUN_STATES
from apps.sprints.services.actor import ActorContext
from apps.sprints.services.chats.task_message_service import TaskMessageService
from apps.sprints.services.exceptions import TaskMutationError
from apps.sprints.services.runs.task_run_service import TaskRunService
from apps.sprints.services.tasks.task_service import TaskService

INTENT = FlowDraftPart.INTENT


class FlowDraftReviewTests(FlowCase):
    def setUp(self) -> None:
        super().setUp()
        for patch in (
            mock.patch.object(TaskRunService, 'dispatch'),
            mock.patch.object(TaskMessageService, 'require_credit'),
        ):
            patch.start()
            self.addCleanup(patch.stop)
        cache.clear()
        FlowSettings.objects.create(project=self.project, automatic_stages=[TaskStatus.PLAN, TaskStatus.SPECS])
        self.planner = ActorContext(user=self.owner, agent_slug=TeamDuties.planner_slug())

    def reviewer(self, task) -> ActorContext:
        """The reviewer, in its own turn on the ticket, as its tools act."""
        turn = TaskRun.objects.filter(session__tickets__task=task, state__in=LIVE_RUN_STATES).latest('created_at')
        return ActorContext(user=self.owner, agent_slug=turn.agent_slug, turn=turn)

    def end_turn(self, task) -> None:
        turn = TaskRun.objects.filter(session__tickets__task=task).latest('created_at')
        with self.captureOnCommitCallbacks(execute=True):
            TaskRunService().mark(turn, TaskRunState.SUCCEEDED)

    def drafted(self, text: str = 'Members sign in by email.'):
        """A ticket moved into an automatic Plan, the planning agent's intent written and its turn ended."""
        task = self.ticket(TaskStatus.BACKLOG, approved=False)
        with self.captureOnCommitCallbacks(execute=True):
            TaskService().set_task_status(actor=self.actor, task=task, status=TaskStatus.PLAN)
        self.write(task, text)
        self.end_turn(task)
        return task

    def write(self, task, text: str) -> None:
        with self.captureOnCommitCallbacks(execute=True):
            FlowDraftWriter().write(actor=self.planner, task=task, part=INTENT, text=text)

    def review(self, task):
        return task.flow_action_runs.get(action='ReviewIntent')

    def last_brief(self, task) -> str:
        return TaskMessage.objects.filter(session__tickets__task=task).latest('created_at').body

    def test_should_ask_the_reviewer_in_place_of_the_owner(self) -> None:
        task = self.drafted()

        self.assertEqual(self.review(task).status, FlowActionRunStatus.RUNNING)
        self.assertIn('approve_ticket_draft', self.last_brief(task))
        self.assertFalse(task.flow_action_runs.filter(action='AskIntentApproval').exists())
        self.assertFalse(NotificationReceipt.objects.filter(event_kind=NotificationEvent.FLOW_INTENT_READY).exists())

    def test_should_ask_the_planner_to_end_once_it_replies_when_the_reviewer_waits_for_it(self) -> None:
        from apps.sprints.models.run_phase import RunPhase

        task = self.ticket(TaskStatus.BACKLOG, approved=False)
        with self.captureOnCommitCallbacks(execute=True):
            TaskService().set_task_status(actor=self.actor, task=task, status=TaskStatus.PLAN)
        turn = TaskRun.objects.filter(session__tickets__task=task).latest('created_at')
        with self.captureOnCommitCallbacks(execute=True):
            TaskRunService().mark(turn, TaskRunState.RUNNING, phase=RunPhase.WRITING)
        self.write(task, 'Members sign in by email.')
        self.assertTrue(self.review(task).waits_out)

        with self.captureOnCommitCallbacks(execute=True):
            TaskRunService().mark(turn, TaskRunState.RUNNING, phase=RunPhase.READY)

        turn.refresh_from_db()
        self.assertIsNotNone(turn.end_asked_at)
        self.assertEqual(self.review(task).status, FlowActionRunStatus.RUNNING)

    def test_should_ask_the_planner_before_the_reviewer_once_another_agent_is_done(self) -> None:
        from apps.sprints.flow.lifecycle.work.ticket_workspace import TicketWorkspace

        task = self.ticket(TaskStatus.BACKLOG, approved=False)
        with self.captureOnCommitCallbacks(execute=True):
            TicketWorkspace().ask(task, TeamDuties.tester_slug(), 'Busy.', role='tester', asked='Something else.')
            TaskService().set_task_status(actor=self.actor, task=task, status=TaskStatus.PLAN)
        self.assertTrue(task.flow_action_runs.get(action='DraftIntent').waits_out)
        # The ticket's agents share its chat: the review waits its turn behind the draft.
        self.assertEqual(self.review(task).status, FlowActionRunStatus.QUEUED)

        self.end_turn(task)

        self.assertIn('write_ticket_draft', self.last_brief(task))
        self.assertEqual(self.review(task).status, FlowActionRunStatus.QUEUED)

    def test_should_move_the_ticket_on_once_the_reviewer_approves(self) -> None:
        task = self.drafted()

        with self.captureOnCommitCallbacks(execute=True):
            FlowDraftApproval().approve(actor=self.reviewer(task), task=task, part=INTENT)

        task.refresh_from_db()
        self.assertEqual(task.status, TaskStatus.SPECS)
        self.assertEqual(
            (self.review(task).status, self.review(task).message),
            (FlowActionRunStatus.DONE, 'The reviewer approved the intent.'),
        )

    def test_should_refuse_an_approval_from_another_turn_while_the_reviewer_reads(self) -> None:
        task = self.drafted()
        reading = self.reviewer(task)
        planner = ActorContext(
            user=self.owner,
            agent_slug=reading.agent_slug,
            turn=TaskRun.objects.create(
                session=reading.turn.session,
                agent_slug=reading.agent_slug,
                state=TaskRunState.SUCCEEDED,
                flow={**reading.turn.flow, 'role': 'planner'},
            ),
        )

        with self.assertRaisesMessage(TaskMutationError, 'Only a person approves this'):
            FlowDraftApproval().approve(actor=planner, task=task, part=INTENT)

        task.refresh_from_db()
        self.assertEqual(task.status, TaskStatus.PLAN)

    def test_should_refuse_the_reviewers_approval_once_the_stage_is_not_automatic(self) -> None:
        task = self.drafted()
        FlowSettings.objects.filter(project=self.project).update(automatic_stages=[])

        with self.assertRaisesMessage(TaskMutationError, 'Only a person approves this'):
            FlowDraftApproval().approve(actor=self.reviewer(task), task=task, part=INTENT)

    def test_should_have_the_planner_rewrite_what_the_reviewer_asked_then_review_again(self) -> None:
        task = self.drafted()

        FlowDraftReviews.ask_changes(actor=self.reviewer(task), task=task, part=INTENT, note='Say who it is for.')
        self.end_turn(task)
        self.assertIn('Say who it is for.', self.last_brief(task))
        self.write(task, 'Members sign in by email, so staff stop resetting passwords.')
        self.end_turn(task)

        self.assertIn('You have asked 1 of 3 times', self.last_brief(task))
        self.assertEqual(self.review(task).status, FlowActionRunStatus.RUNNING)

    def test_should_refuse_more_changes_after_the_last_round(self) -> None:
        task = self.drafted()
        review = FlowDraftReviews.of(task, INTENT)
        type(review).objects.filter(pk=review.pk).update(rounds=FlowDraftReviews.MOST_ROUNDS)

        with self.assertRaisesMessage(TaskMutationError, 'hand_ticket_back'):
            FlowDraftReviews.ask_changes(actor=self.reviewer(task), task=task, part=INTENT, note='Still unclear.')

    def test_should_finish_when_the_reviewer_hands_the_ticket_back(self) -> None:
        task = self.drafted()

        with self.captureOnCommitCallbacks(execute=True):
            FlowBlock().hand_back(actor=self.reviewer(task), task=task, reason='Decide which users this is for.')

        self.assertEqual(
            (self.review(task).status, self.review(task).message),
            (FlowActionRunStatus.DONE, 'The reviewer handed the ticket back to its owner.'),
        )

    def test_should_fail_when_the_reviewer_stops_without_deciding(self) -> None:
        task = self.drafted()

        self.end_turn(task)

        self.assertEqual(self.review(task).status, FlowActionRunStatus.FAILED)
        self.assertIn('without approving the intent', self.review(task).message)

    def test_should_not_let_an_agent_approve_outside_a_review(self) -> None:
        FlowSettings.objects.filter(project=self.project).update(automatic_stages=[])
        task = self.ticket(TaskStatus.PLAN, approved=False, intent='Wanted.')

        with self.assertRaisesMessage(TaskMutationError, 'Only a person approves this'):
            FlowDraftApproval().approve(actor=self.planner, task=task, part=INTENT)
