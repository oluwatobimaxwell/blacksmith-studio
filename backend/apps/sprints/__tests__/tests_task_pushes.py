"""A ticket's work a reply at a time: each push kept with where the branch stood before it, listed with what was
asked, read on its own, and undone through the teammate."""

from __future__ import annotations

from unittest import mock

from rest_framework.response import Response
from rest_framework.test import APITestCase

from apps.github.tests._factories import make_project, make_sprint, make_task, make_user
from apps.sprints.models import TaskMessage, TaskPush, TaskRun
from apps.sprints.services.tasks.task_push_service import TaskPushService

SHA_1 = '1' * 40
SHA_2 = '2' * 40


class TaskPushesTests(APITestCase):
    def setUp(self) -> None:
        self.owner = make_user()
        self.task = make_task(make_sprint(make_project(self.owner)))
        self.task.github_branch = 'feat/logout'
        self.task.save(update_fields=['github_branch'])
        self.run = TaskRun.objects.create(task=self.task, agent_slug='maya', kind='chat', state='running')
        self.client.force_authenticate(self.owner)

    def push(self, sha: str) -> TaskPush | None:
        return TaskPushService().record(self.run, branch='feat/logout', commit_sha=sha)

    def test_should_keep_each_push_with_where_the_branch_stood_before_it(self) -> None:
        first = self.push(SHA_1)
        second = self.push(SHA_2)

        self.assertEqual((first.before_sha, second.before_sha), ('', SHA_1))

    def test_should_not_keep_a_push_that_moved_nothing(self) -> None:
        self.push(SHA_1)

        self.assertIsNone(self.push(SHA_1))
        self.assertEqual(TaskPush.objects.count(), 1)

    def test_should_list_the_turns_newest_first_with_what_was_asked(self) -> None:
        TaskMessage.objects.create(task=self.task, author=self.owner, body='Add the logout button')
        self.push(SHA_1)
        TaskMessage.objects.create(task=self.task, author=self.owner, body='Now   style it\nlike the header')
        self.push(SHA_2)

        response = self.client.get(f'/api/tasks/{self.task.pk}/pushes/')

        self.assertEqual(
            [(each['commit_sha'], each['asked']) for each in response.data],
            [(SHA_2, 'Now style it like the header'), (SHA_1, 'Add the logout button')],
        )

    def test_should_read_one_push_on_its_own(self) -> None:
        self.push(SHA_1)
        second = self.push(SHA_2)

        with mock.patch('apps.github.services.task_pr_service.TaskPrService.get_push_files', return_value=[]) as read:
            response = self.client.get(f'/api/tasks/{self.task.pk}/pr/files/?push={second.pk}')

        self.assertEqual(response.status_code, 200)
        self.assertEqual(read.call_args.args[1], second)

    def test_should_refuse_a_push_from_another_ticket(self) -> None:
        other = make_task(self.task.sprint, code='TXN-002')
        stray = TaskPush.objects.create(task=other, branch='feat/logout', commit_sha=SHA_1)

        response = self.client.get(f'/api/tasks/{self.task.pk}/pr/files/?push={stray.pk}')

        self.assertEqual(response.status_code, 404)

    def test_should_ask_the_teammate_to_revert_what_one_push_did(self) -> None:
        self.push(SHA_1)
        second = self.push(SHA_2)

        with mock.patch('apps.sprints.views.task_decision.TaskDecisionMixin._say', return_value=Response(status=201)) as say:
            self.client.post(f'/api/tasks/{self.task.pk}/pushes/{second.pk}/undo/')

        body = say.call_args.args[2]
        self.assertIn(f'git revert --no-edit {SHA_1}..{SHA_2}', body)

    def test_should_revert_the_first_push_from_the_default_branch(self) -> None:
        first = self.push(SHA_1)

        self.assertIn(f'git revert --no-edit main..{SHA_1}', TaskPushService.undo_note(first, base='main'))

    def test_should_let_only_someone_who_decides_for_the_ticket_undo(self) -> None:
        first = self.push(SHA_1)
        self.client.force_authenticate(make_user('stranger@example.com'))

        response = self.client.post(f'/api/tasks/{self.task.pk}/pushes/{first.pk}/undo/')

        self.assertIn(response.status_code, (403, 404))
