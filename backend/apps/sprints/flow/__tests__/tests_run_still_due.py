"""A stage agent's run queued behind other work is read again as a worker takes it: a stage made manual, a project off
Flow or a ticket handed to its owner in the meantime keeps it from starting, and it says why."""

from __future__ import annotations

from unittest import mock

from django.utils import timezone

from apps.sprints.flow.__tests__._flow_tester_case import FlowTesterCase
from apps.sprints.flow.lifecycle.actions.flow_action_runner import FlowActionRunner
from apps.sprints.models import FlowActionRunStatus, FlowSettings, TaskRun, TaskStatus


class RunStillDueTests(FlowTesterCase):
    def queued_tester(self):
        """A ticket moved into an automatic Test, its tester's run written but no worker at it yet."""
        with mock.patch('apps.sprints.tasks.flow_run_actions.delay'):
            task = self.tested()
        run = self.run_of(task)
        self.assertEqual(run.status, FlowActionRunStatus.QUEUED)
        return task, run

    def work(self, task) -> None:
        with self.captureOnCommitCallbacks(execute=True):
            FlowActionRunner().run_ticket(task.pk)

    def test_should_start_the_tester_while_test_is_still_automatic(self) -> None:
        task, run = self.queued_tester()

        self.work(task)

        run.refresh_from_db()
        self.assertEqual(run.status, FlowActionRunStatus.RUNNING)

    def test_should_not_start_the_tester_once_test_was_made_manual(self) -> None:
        task, run = self.queued_tester()
        FlowSettings.objects.filter(project=self.project).update(automatic_stages=[])

        self.work(task)

        run.refresh_from_db()
        self.assertEqual(
            (run.status, run.message), (FlowActionRunStatus.DONE, 'Test was made manual before this could start.')
        )
        self.assertFalse(TaskRun.objects.filter(session__tickets__task=task).exists())

    def test_should_not_start_the_tester_on_a_ticket_handed_to_its_owner(self) -> None:
        task, run = self.queued_tester()
        type(task).objects.filter(pk=task.pk).update(blocked_at=timezone.now(), blocked_reason='Waiting on a key.')

        self.work(task)

        run.refresh_from_db()
        self.assertEqual(run.status, FlowActionRunStatus.DONE)
        self.assertIn('handed to its owner', run.message)

    def test_should_not_start_the_tester_once_the_ticket_left_test(self) -> None:
        task, run = self.queued_tester()
        type(task).objects.filter(pk=task.pk).update(status=TaskStatus.BUILD)

        self.work(task)

        run.refresh_from_db()
        self.assertEqual(
            (run.status, run.message), (FlowActionRunStatus.DONE, 'The ticket left Test before this could start.')
        )
