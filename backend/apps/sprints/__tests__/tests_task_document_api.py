"""A task written as one document: added to a sprint or changed, saved whole with what it waits on."""

from __future__ import annotations

from rest_framework.test import APITestCase

from apps.projects.models import ProjectMembership

from apps.sprints.models import SprintStatus, Task, TaskDependency, TaskStatus
from apps.sprints.services.__tests__._factories import actor_for, seed_project, seed_sprint, seed_user
from apps.sprints.services.tasks.task_service import TaskService


class TaskDocumentApiTests(APITestCase):
    def setUp(self) -> None:
        self.owner = seed_user()
        self.project = seed_project(self.owner)
        self.sprint = seed_sprint(self.project, status=SprintStatus.ACTIVE)
        self.first = TaskService().create_task(actor=actor_for(self.owner), sprint=self.sprint, title='Sign-in form')
        self.client.force_authenticate(user=self.owner)

    def _add(self, **fields):
        return self.client.post(f'/api/task-document/sprints/{self.sprint.pk}/', {'title': 'Receipts', **fields}, format='json')

    def _save(self, task: Task, **fields):
        return self.client.put(f'/api/task-document/{task.pk}/', {'title': task.title, **fields}, format='json')

    def test_should_open_a_new_task_with_the_others_on_its_sprint(self) -> None:
        response = self.client.get(f'/api/task-document/sprints/{self.sprint.pk}/')

        self.assertIsNone(response.data['task'])
        self.assertEqual([other['title'] for other in response.data['others']], ['Sign-in form'])

    def test_should_add_a_task_to_to_do_last_with_what_it_waits_on(self) -> None:
        response = self._add(description='Email a receipt.', domain='backend', priority='high', waits_on=[str(self.first.pk)])

        task = Task.objects.get(title='Receipts')
        self.assertEqual(response.status_code, 201)
        self.assertEqual((task.status, task.domain, task.priority), (TaskStatus.TODO, 'backend', 'high'))
        self.assertGreater(task.order, self.first.order)
        self.assertEqual(response.data['task']['waits_on'], [str(self.first.pk)])

    def test_should_add_a_task_marked_as_needing_a_design_review(self) -> None:
        response = self._add(domain='backend', needs_design_review=True)

        self.assertEqual(response.data['task']['needs_design_review'], True)
        self.assertTrue(Task.objects.get(title='Receipts').needs_design_review)

    def test_should_change_whether_a_task_needs_a_design_review_and_leave_it_when_not_sent(self) -> None:
        self._save(self.first, needs_design_review=False)
        self.first.refresh_from_db()
        self.assertIs(self.first.needs_design_review, False)

        self._save(self.first)
        self.first.refresh_from_db()
        self.assertIs(self.first.needs_design_review, False)

        self._save(self.first, needs_design_review=None)
        self.first.refresh_from_db()
        self.assertIsNone(self.first.needs_design_review)

    def test_should_add_a_draft_to_a_draft_sprint(self) -> None:
        self.sprint.status = SprintStatus.DRAFT
        self.sprint.save(update_fields=['status'])

        self._add()

        self.assertEqual(Task.objects.get(title='Receipts').status, TaskStatus.DRAFT)

    def test_should_save_a_task_whole_and_replace_what_it_waits_on(self) -> None:
        other = TaskService().create_task(actor=actor_for(self.owner), sprint=self.sprint, title='Session')
        TaskDependency.objects.create(task=self.first, depends_on=other)

        response = self._save(self.first, title='Sign-in page', domain='frontend', waits_on=[])

        self.first.refresh_from_db()
        self.assertEqual(response.status_code, 200)
        self.assertEqual((self.first.title, self.first.domain), ('Sign-in page', 'frontend'))
        self.assertFalse(self.first.dependencies.exists())

    def test_should_refuse_to_wait_in_a_circle(self) -> None:
        other = TaskService().create_task(actor=actor_for(self.owner), sprint=self.sprint, title='Session')
        TaskDependency.objects.create(task=other, depends_on=self.first)

        response = self._save(self.first, waits_on=[str(other.pk)])

        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.data['detail'], 'Those tasks already wait on this one, so it cannot wait on them.')

    def test_should_refuse_to_wait_on_itself(self) -> None:
        response = self._save(self.first, waits_on=[str(self.first.pk)])

        self.assertEqual(response.data['detail'], 'A task cannot wait on itself.')

    def test_should_assign_only_someone_on_the_project(self) -> None:
        stranger = seed_user(email='zed@example.com')

        response = self._save(self.first, assignee_user=stranger.pk)

        self.assertEqual(response.status_code, 400)

    def test_should_refuse_a_member_who_cannot_manage_sprints(self) -> None:
        member = seed_user(email='ama@example.com')
        ProjectMembership.objects.create(project=self.project, user=member)
        self.client.force_authenticate(user=member)

        self.assertEqual(self._save(self.first, title='Changed').status_code, 403)

    def test_should_hide_a_task_from_somebody_outside_the_project(self) -> None:
        self.client.force_authenticate(user=seed_user(email='zed@example.com'))

        self.assertEqual(self.client.get(f'/api/task-document/{self.first.pk}/').status_code, 404)


class TaskDomainApiTests(APITestCase):
    def setUp(self) -> None:
        self.owner = seed_user()
        self.project = seed_project(self.owner)
        self.sprint = seed_sprint(self.project, status=SprintStatus.ACTIVE)
        self.task = TaskService().create_task(actor=actor_for(self.owner), sprint=self.sprint, title='Sign-in form')
        self.client.force_authenticate(user=self.owner)

    def test_should_change_the_kind_of_work_on_its_own(self) -> None:
        response = self.client.post(f'/api/tasks/{self.task.pk}/domain/', {'domain': 'frontend'}, format='json')

        self.task.refresh_from_db()
        self.assertEqual((response.status_code, response.data['domain'], self.task.title), (200, 'frontend', 'Sign-in form'))

    def test_should_refuse_a_kind_of_work_that_does_not_exist(self) -> None:
        response = self.client.post(f'/api/tasks/{self.task.pk}/domain/', {'domain': 'cooking'}, format='json')

        self.assertEqual(response.status_code, 400)

    def test_should_hide_the_task_from_somebody_outside_the_project(self) -> None:
        self.client.force_authenticate(user=seed_user(email='zed@example.com'))

        response = self.client.post(f'/api/tasks/{self.task.pk}/domain/', {'domain': 'frontend'}, format='json')

        self.assertEqual(response.status_code, 404)
