"""`GET /api/tasks/{id}/` names the tickets either side of it on its board, in the order the board shows them."""

from __future__ import annotations

from django.utils import timezone
from rest_framework.test import APIClient

from apps.projects.models import DeliveryMode
from apps.sprints.flow.__tests__._flow_case import FlowCase
from apps.sprints.models import TaskStatus


class TaskNeighboursTests(FlowCase):
    def setUp(self) -> None:
        super().setUp()
        self.people(1)
        self.client = APIClient()
        self.client.force_authenticate(self.owner)

    def neighbours(self, task) -> tuple[str | None, str | None]:
        found = self.client.get(f'/api/tasks/{task.pk}/').data['neighbours']
        return tuple(side and side['code'] for side in (found['previous'], found['next']))

    def test_should_step_column_by_column_as_a_flow_board_shows_them(self) -> None:
        build = self.ticket(TaskStatus.BUILD, order=1)
        plan = self.ticket(TaskStatus.PLAN, order=2)
        maintain = self.ticket(TaskStatus.MAINTAIN, order=0)

        self.assertEqual(self.neighbours(plan), (None, build.code))
        self.assertEqual(self.neighbours(build), (plan.code, maintain.code))
        self.assertEqual(self.neighbours(maintain), (build.code, None))

    def test_should_put_the_urgent_ticket_first_in_its_column(self) -> None:
        first = self.ticket(TaskStatus.TEST, order=1)
        urgent = self.ticket(TaskStatus.TEST, order=2, expedite=True)

        self.assertEqual(self.neighbours(urgent), (None, first.code))

    def test_should_skip_what_the_board_does_not_show(self) -> None:
        before = self.ticket(TaskStatus.BACKLOG, order=1)
        self.ticket(TaskStatus.DONE, order=2, completed_at=timezone.now() - timezone.timedelta(days=60))
        self.ticket(TaskStatus.CANCELLED, order=3)
        after = self.ticket(TaskStatus.DONE, order=4, completed_at=timezone.now())

        self.assertEqual(self.neighbours(before), (None, after.code))

    def test_should_have_none_for_a_ticket_off_the_board(self) -> None:
        self.ticket(TaskStatus.BUILD)
        cancelled = self.ticket(TaskStatus.CANCELLED)

        self.assertEqual(self.neighbours(cancelled), (None, None))

    def test_should_step_lane_by_lane_on_a_sprint(self) -> None:
        self.project.delivery_mode = DeliveryMode.SPRINT
        self.project.save(update_fields=['delivery_mode'])
        done = self.ticket(TaskStatus.DONE, order=1)
        todo = self.ticket(TaskStatus.TODO, order=2)

        self.assertEqual(self.neighbours(todo), (None, done.code))

    def test_should_leave_the_list_without_them(self) -> None:
        self.ticket(TaskStatus.BUILD)

        row = self.client.get('/api/tasks/', {'sprint_id': str(self.board.pk)}).data['results'][0]

        self.assertNotIn('neighbours', row)
