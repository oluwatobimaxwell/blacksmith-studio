"""A ticket whose pull request GitHub has merged is let into Done without its checks, and the ticket says so."""

from __future__ import annotations

from django.test import TestCase

from apps.comments.models import Comment
from apps.github.models import PullRequest
from apps.github.models.pull_request import PullRequestStatus
from apps.sprints.models import SprintStatus, TaskStatus
from apps.sprints.services import ActorContext, TaskMutationError, TaskService

from apps.sprints.__tests__.factories import make_project, make_sprint, make_task, make_user


class MergedPrDoneTests(TestCase):
    def setUp(self) -> None:
        self.user = make_user()
        self.user.first_name, self.user.last_name = 'Ada', 'Obi'
        self.user.save(update_fields=['first_name', 'last_name'])
        self.project = make_project(self.user)
        self.task = make_task(make_sprint(self.project), status=TaskStatus.IN_REVIEW)
        self.task.github_branch = 'S1-003-tinypool'
        self.task.github_pr_number = 80
        self.task.save(update_fields=['github_branch', 'github_pr_number'])

    def _pull_request(self, status: str) -> None:
        PullRequest.objects.create(
            project=self.project, task=self.task, pr_number=80, repo_full_name='octo/repo',
            head_branch=self.task.github_branch, status=status,
        )

    def _done(self):
        return TaskService().set_task_status(actor=ActorContext(user=self.user), task=self.task, status=TaskStatus.DONE)

    def test_should_mark_done_without_a_review_when_github_merged_the_pull_request(self) -> None:
        self._pull_request(PullRequestStatus.MERGED)

        task = self._done()

        self.assertEqual(task.status, TaskStatus.DONE)
        bodies = list(Comment.objects.values_list('body', flat=True))
        self.assertEqual(len(bodies), 1)
        self.assertIn('Ada Obi marked this ticket as done without its checks being passed', bodies[0])
        self.assertIn('pull request #80 is already merged on GitHub', bodies[0])

    def test_should_mark_done_on_a_sprint_that_is_not_running_when_the_pull_request_is_merged(self) -> None:
        self._pull_request(PullRequestStatus.MERGED)
        self.task.sprint.status = SprintStatus.COMPLETED
        self.task.sprint.save(update_fields=['status'])

        self.assertEqual(self._done().status, TaskStatus.DONE)

    def test_should_mark_done_past_every_check_with_the_note_when_the_pull_request_is_merged(self) -> None:
        self._pull_request(PullRequestStatus.MERGED)
        self.task.sprint.status = SprintStatus.COMPLETED
        self.task.sprint.save(update_fields=['status'])

        self.assertEqual(self._done().status, TaskStatus.DONE)
        self.assertTrue(Comment.objects.filter(body__contains='is already merged on GitHub').exists())

    def test_should_mark_done_when_the_named_pull_request_is_merged_though_another_was_opened_for_it_since(self) -> None:
        self._pull_request(PullRequestStatus.MERGED)
        PullRequest.objects.create(
            project=self.project, task=self.task, pr_number=81, repo_full_name='octo/repo',
            head_branch='S1-003-again', status=PullRequestStatus.OPEN,
        )

        self.assertEqual(self._done().status, TaskStatus.DONE)

    def test_should_keep_the_checks_while_the_pull_request_is_open(self) -> None:
        self._pull_request(PullRequestStatus.OPEN)

        with self.assertRaises(TaskMutationError):
            self._done()

        self.task.refresh_from_db()
        self.assertEqual(self.task.status, TaskStatus.IN_REVIEW)
        self.assertFalse(Comment.objects.filter(body__contains='already merged').exists())
