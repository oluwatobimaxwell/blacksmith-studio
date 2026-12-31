"""A ticket that passed Test while Deploy was full: it waits in Test, and moves into Deploy once Deploy has room."""

from __future__ import annotations

from unittest import mock

from apps.sprints.flow.__tests__._flow_tester_case import FlowTesterCase
from apps.sprints.flow.services import FlowAutoPull
from apps.sprints.models import FlowSettings, Task, TaskStatus
from apps.sprints.services.tasks.stage_routes.flow_stage_route import FlowStageRoute


class FlowHeldMoveTests(FlowTesterCase):
    def setUp(self) -> None:
        super().setUp()
        # Reviewed with CI green: Review's own checks are tested with its stage.
        patch = mock.patch.object(FlowStageRoute, 'review_passed', return_value=True)
        patch.start()
        self.addCleanup(patch.stop)
        FlowSettings.objects.filter(pk=self.settings.pk).update(deploy_limit=2)

    def test_should_move_a_ticket_that_passed_test_into_deploy_once_deploy_has_room(self) -> None:
        task = self.tested()
        waiting = self.fill(TaskStatus.DEPLOY, 2, owner=self.people(2)[1])
        with self.captureOnCommitCallbacks(execute=True):
            self.mark_all(task)
        task.refresh_from_db()
        self.assertEqual(task.status, TaskStatus.TEST)

        Task.objects.filter(pk=waiting[0].pk).update(status=TaskStatus.DONE)
        with self.captureOnCommitCallbacks(execute=True):
            FlowAutoPull().run(self.project)

        task.refresh_from_db()
        self.assertEqual(task.status, TaskStatus.DEPLOY)

    def test_should_leave_a_ticket_that_passed_test_while_deploy_stays_full(self) -> None:
        task = self.tested()
        self.fill(TaskStatus.DEPLOY, 2, owner=self.people(2)[1])
        with self.captureOnCommitCallbacks(execute=True):
            self.mark_all(task)

        with self.captureOnCommitCallbacks(execute=True):
            self.assertEqual(FlowAutoPull().run(self.project), 0)

        task.refresh_from_db()
        self.assertEqual(task.status, TaskStatus.TEST)
