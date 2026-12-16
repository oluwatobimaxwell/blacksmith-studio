"""`POST /tasks/<id>/move/`: a ticket onto another sprint of its project."""

from __future__ import annotations

from datetime import date

from django.test import TestCase
from rest_framework.test import APIClient

from apps.sprints.models import SprintStatus
from apps.sprints.services.__tests__._factories import seed_project, seed_sprint, seed_teammate_task, seed_user


class TaskMoveViewTests(TestCase):
    def setUp(self) -> None:
        self.user, self.project, self.task = seed_teammate_task()
        self.target = seed_sprint(
            self.project, number=9, status=SprintStatus.PLANNED, start=date(2026, 6, 1), end=date(2026, 6, 15),
        )
        self.client = APIClient()
        self.client.force_authenticate(self.user)

    def _move(self, sprint_id):
        return self.client.post(f'/api/tasks/{self.task.pk}/move/', {'sprint_id': str(sprint_id)}, format='json')

    def test_should_move_the_ticket_and_answer_with_it(self) -> None:
        answer = self._move(self.target.pk)

        self.assertEqual(answer.status_code, 200, answer.content)
        self.assertEqual(str(answer.json()['sprint']), str(self.target.pk))

    def test_should_refuse_a_sprint_of_another_project(self) -> None:
        other = seed_sprint(seed_project(self.user, name='Other'), number=1, status=SprintStatus.ACTIVE)

        answer = self._move(other.pk)

        self.assertEqual(answer.status_code, 400)
        self.assertIn('sprint_id', answer.json())

    def test_should_say_why_a_sprint_cannot_take_it(self) -> None:
        over = seed_sprint(self.project, number=10, status=SprintStatus.COMPLETED, start=date(2026, 7, 1), end=date(2026, 7, 9))

        answer = self._move(over.pk)

        self.assertEqual(answer.status_code, 400)
        self.assertIn('running or still to come', answer.json()['detail'])

    def test_should_refuse_someone_who_does_not_plan_the_sprints(self) -> None:
        self.client.force_authenticate(seed_user('stranger@example.com'))

        self.assertIn(self._move(self.target.pk).status_code, (403, 404))
