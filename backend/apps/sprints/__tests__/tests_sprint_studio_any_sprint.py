"""Any sprint opens in the sprint plan: whoever manages the project can keep changing it, others only look."""

from __future__ import annotations

from rest_framework.test import APITestCase

from apps.sprints.models import SprintStatus, Task, TaskStatus
from apps.sprints.services.__tests__._factories import actor_for, seed_project, seed_sprint, seed_user
from apps.sprints.services.tasks.task_service import TaskService


class _Case(APITestCase):
    def setUp(self) -> None:
        self.owner = seed_user()
        self.project = seed_project(self.owner)
        self.client.force_authenticate(user=self.owner)

    def _task(self, sprint, title: str = 'Existing') -> Task:
        return TaskService().create_task(actor=actor_for(self.owner), sprint=sprint, title=title)

    def _url(self, sprint, rest: str = '') -> str:
        return f'/api/sprint-studio/{sprint.pk}/{rest}'

    def _save(self, sprint, tasks: list[dict], goal: str = 'Revisited'):
        plan = {'name': 'Payments', 'goal': goal, 'start_date': '2026-11-02', 'end_date': '2026-11-16', 'tasks': tasks}
        return self.client.put(self._url(sprint), plan, format='json')

    @staticmethod
    def _kept(task: Task) -> dict:
        return {'key': str(task.pk), 'id': str(task.pk), 'title': task.title}


class OpenAnySprintTests(_Case):
    def test_should_answer_for_a_sprint_of_every_status(self) -> None:
        for number, status in enumerate((SprintStatus.PLANNED, SprintStatus.ACTIVE, SprintStatus.COMPLETED, SprintStatus.ARCHIVED), 10):
            with self.subTest(status=status):
                sprint = seed_sprint(self.project, number=number, status=status)

                response = self.client.get(self._url(sprint))

                self.assertEqual((response.status_code, response.data['status']), (200, status))

    def test_should_let_a_manager_change_a_sprint_of_any_status(self) -> None:
        planned = seed_sprint(self.project, status=SprintStatus.PLANNED)
        done = seed_sprint(self.project, number=2, status=SprintStatus.COMPLETED)

        for sprint in (planned, done):
            with self.subTest(status=sprint.status):
                response = self._save(sprint, [])

                self.assertEqual((response.status_code, response.data['goal']), (200, 'Revisited'))

    def test_should_keep_the_drafts_list_to_drafts(self) -> None:
        seed_sprint(self.project, status=SprintStatus.ACTIVE)

        response = self.client.get(f'/api/projects/{self.project.pk}/sprint-studio/')

        self.assertEqual(response.data['results'], [])


class CommittedSprintTests(_Case):
    def setUp(self) -> None:
        super().setUp()
        self.sprint = seed_sprint(self.project, status=SprintStatus.ACTIVE)
        self.task = self._task(self.sprint)

    def test_should_add_a_task_straight_to_to_do(self) -> None:
        self._save(self.sprint, [self._kept(self.task), {'key': 'new', 'title': 'Receipts'}])

        self.assertEqual(self.sprint.tasks.get(title='Receipts').status, TaskStatus.TODO)

    def test_should_remove_a_task_nobody_has_started(self) -> None:
        self._save(self.sprint, [])

        self.assertFalse(Task.objects.filter(pk=self.task.pk).exists())

    def test_should_refuse_to_remove_a_task_already_started(self) -> None:
        Task.objects.filter(pk=self.task.pk).update(status=TaskStatus.IN_PROGRESS)

        response = self._save(self.sprint, [])

        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.data['detail'], '"Existing" has been started, so it has to stay on the sprint.')

    def test_should_refuse_to_commit_or_discard_it(self) -> None:
        self.assertEqual(self.client.post(self._url(self.sprint, 'commit/')).status_code, 400)
        self.assertEqual(self.client.delete(self._url(self.sprint)).status_code, 400)


class ReadOnlyMemberTests(_Case):
    """Changing a sprint is the project's `can_manage_sprints`, whatever
    its status: a member without it can look, and nothing else."""

    def setUp(self) -> None:
        super().setUp()
        from apps.projects.models import ProjectMembership

        self.member = seed_user(email='ama@example.com')
        ProjectMembership.objects.create(project=self.project, user=self.member)
        self.sprint = seed_sprint(self.project, status=SprintStatus.ACTIVE)
        self.task = self._task(self.sprint)
        self.client.force_authenticate(user=self.member)

    def test_should_show_the_sprint_to_a_member(self) -> None:
        response = self.client.get(self._url(self.sprint))

        self.assertEqual((response.status_code, response.data['id']), (200, str(self.sprint.pk)))

    def test_should_refuse_every_change_from_a_member_who_cannot_manage_sprints(self) -> None:
        attempts = (
            self._save(self.sprint, [self._kept(self.task)]),
            self.client.post(f'/api/projects/{self.project.pk}/sprint-studio/'),
        )

        for response in attempts:
            self.assertEqual(response.status_code, 403)
            self.assertEqual(str(response.data['detail']), 'Only people who manage this project can change its sprints.')

