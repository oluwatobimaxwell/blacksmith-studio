"""Flow as a state machine: every Flow move goes through `FlowMover`. The stage entered decides with its rules, in
order; once the move is saved, the stages crossed run their leaving and entering actions, and the log says what ran."""

from __future__ import annotations

from unittest import mock

from apps.projects.models import DeliveryMode
from apps.sprints.flow.__tests__._flow_case import FlowCase
from apps.sprints.flow.lifecycle.machine import FlowMachine, FlowMover
from apps.sprints.flow.lifecycle.moves import FlowMove, FlowStep
from apps.sprints.flow.lifecycle.stages import BuildStage, StageRegistry
from apps.sprints.flow.lifecycle.stages.common.actions import StopTeammate
from apps.sprints.flow.lifecycle.stages.on_build.actions import HandBackFindings, StartTeammate
from apps.sprints.flow.services.flow_stages import FlowStages
from apps.sprints.models import TaskStatus
from apps.sprints.services.exceptions import TaskMutationError
from apps.sprints.services.tasks.task_service import TaskService

LOGGER = 'apps.sprints.flow.lifecycle'


class FlowMachineTests(FlowCase):
    def setUp(self) -> None:
        super().setUp()
        self.placeholder_actions()

    def move(self, task, status: str, **options):
        with self.captureOnCommitCallbacks(execute=True):
            return TaskService().set_task_status(actor=self.actor, task=task, status=status, **options)

    def names(self, actions) -> list[str]:
        return [type(action).__name__ for action in actions]

    def test_should_have_a_state_for_every_status_a_flow_ticket_takes(self) -> None:
        for status in FlowStages.ON_FLOW:
            self.assertTrue(FlowMachine.takes(status), status)
        self.assertFalse(FlowMachine.takes(TaskStatus.IN_PROGRESS))

    def test_should_register_a_stage_class_for_each_stage_with_rules_or_actions(self) -> None:
        for status in (TaskStatus.PLAN, TaskStatus.SPECS, TaskStatus.BUILD, TaskStatus.TEST, TaskStatus.DEPLOY):
            self.assertEqual(StageRegistry.of(status).status, status)
        self.assertIsInstance(StageRegistry.of(TaskStatus.BUILD), BuildStage)
        self.assertIsNone(StageRegistry.of(TaskStatus.BACKLOG))

    def test_should_refuse_with_the_first_rule_and_leave_the_ticket_where_it_was(self) -> None:
        task = self.ticket(TaskStatus.PLAN, approved=False)

        with self.assertRaisesMessage(TaskMutationError, 'Approve the intent before the ticket moves to Specs.'):
            self.move(task, TaskStatus.SPECS)

        task.refresh_from_db()
        self.assertEqual(task.status, TaskStatus.PLAN)
        self.assertFalse(task.status_changes.filter(to_status=TaskStatus.SPECS).exists())

    def test_should_refuse_a_status_flow_has_no_column_for(self) -> None:
        task = self.ticket(TaskStatus.SPECS)

        with self.assertRaisesMessage(TaskMutationError, 'Flow has no In progress column'):
            self.move(task, TaskStatus.IN_PROGRESS)

    def test_should_move_a_ticket_a_switch_left_in_a_sprint_status(self) -> None:
        kept = self.ticket(TaskStatus.TODO)

        self.move(kept, TaskStatus.CANCELLED)

        kept.refresh_from_db()
        self.assertEqual(kept.status, TaskStatus.CANCELLED)
        other = self.ticket(TaskStatus.IN_PROGRESS)
        self.move(other, TaskStatus.BACKLOG)
        other.refresh_from_db()
        self.assertEqual(other.status, TaskStatus.BACKLOG)

    def test_should_keep_the_stage_rules_for_a_ticket_arriving_from_a_sprint_status(self) -> None:
        kept = self.ticket(TaskStatus.TODO, approved=False)

        with self.assertRaisesMessage(TaskMutationError, 'Approve the intent before the ticket moves to Specs.'):
            self.move(kept, TaskStatus.SPECS)

    def test_should_run_the_actions_of_the_stages_crossed_once_the_move_is_saved(self) -> None:
        task = self.ticket(TaskStatus.SPECS)

        with self.assertLogs(LOGGER, 'INFO') as logs:
            self.move(task, TaskStatus.BUILD)

        said = '\n'.join(logs.output)
        self.assertIn(f'Flow {task.code} entered Build (Specs → Build): 1 actions.', said)
        self.assertIn(StartTeammate.summary, said)
        self.assertIn('StartTeammate is not built yet.', said)
        self.assertNotIn('HandBackFindings', said)
        task.refresh_from_db()
        self.assertEqual(task.status, TaskStatus.BUILD)

    def test_should_hand_back_findings_only_to_work_sent_back(self) -> None:
        task = self.ticket(TaskStatus.DEPLOY)
        step = FlowStep(FlowMove(task, self.actor), TaskStatus.DEPLOY, TaskStatus.BUILD)

        self.assertTrue(HandBackFindings().applies(step))
        self.assertFalse(HandBackFindings().applies(FlowStep(step.move, TaskStatus.SPECS, TaskStatus.BUILD)))

    def test_should_keep_running_the_rest_when_an_action_fails(self) -> None:
        task = self.ticket(TaskStatus.BUILD, approved=False)

        with mock.patch.object(StopTeammate, 'run', side_effect=RuntimeError('boom')):
            with self.assertLogs(LOGGER, 'INFO') as logs:
                self.move(task, TaskStatus.PLAN)

        said = '\n'.join(logs.output)
        self.assertIn('StopTeammate failed', said)
        self.assertIn('DraftIntent is not built yet.', said)

    def test_should_run_nothing_when_the_move_rolls_back(self) -> None:
        task = self.ticket(TaskStatus.SPECS)

        with mock.patch.object(StartTeammate, 'run') as run:
            with self.captureOnCommitCallbacks(execute=False) as callbacks:
                TaskService().set_task_status(actor=self.actor, task=task, status=TaskStatus.BUILD)

        run.assert_not_called()
        self.assertTrue(callbacks)

    def test_should_move_a_sprint_ticket_without_the_machine(self) -> None:
        self.project.delivery_mode = DeliveryMode.SPRINT
        self.project.save(update_fields=['delivery_mode'])
        task = self.ticket(TaskStatus.TODO)

        with mock.patch.object(FlowMover, 'move') as moved:
            self.move(task, TaskStatus.IN_PROGRESS)

        moved.assert_not_called()
        task.refresh_from_db()
        self.assertEqual(task.status, TaskStatus.IN_PROGRESS)
