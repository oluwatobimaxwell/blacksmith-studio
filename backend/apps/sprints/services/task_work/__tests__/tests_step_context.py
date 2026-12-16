"""Whether a ticket's branch holds work its own runs pushed."""

from __future__ import annotations

from django.test import TestCase

from apps.sprints.models import TaskRun, TaskRunState
from apps.sprints.utils.enums import TaskRunKind
from apps.sprints.services.__tests__._factories import seed_teammate_task
from apps.sprints.services.task_work.step_context import StepContext

BRANCH = 'feat/ATL-7-add-the-reviews-endpoint'


class PushedBeforeTests(TestCase):
    def setUp(self) -> None:
        _, _, self.task = seed_teammate_task()
        self.task.github_branch = BRANCH
        self.task.save(update_fields=['github_branch'])

    def _run(self, **fields) -> TaskRun:
        return TaskRun.objects.create(
            task=self.task, kind=TaskRunKind.TURN, agent_slug='tunde', state=TaskRunState.SUCCEEDED, **fields,
        )

    def _next(self) -> TaskRun:
        """The run about to start on the ticket, which asks."""
        return TaskRun(task=self.task, kind=TaskRunKind.TURN, agent_slug='tunde')

    def test_should_not_count_a_branch_that_was_only_linked(self) -> None:
        self.assertFalse(StepContext.pushed_before(self._next()))

    def test_should_count_a_branch_a_run_pushed_to(self) -> None:
        self._run(branch=BRANCH, commit_sha='a' * 40)

        self.assertTrue(StepContext.pushed_before(self._next()))

    def test_should_not_count_a_push_to_another_branch(self) -> None:
        self._run(branch='feat/something-else', commit_sha='a' * 40)

        self.assertFalse(StepContext.pushed_before(self._next()))

    def test_should_count_a_branch_with_a_pull_request(self) -> None:
        self.task.github_pr_number = 12
        self.task.save(update_fields=['github_pr_number'])

        self.assertTrue(StepContext.pushed_before(self._next()))


class CommitIdentityTests(TestCase):
    def test_should_sign_a_sessions_commits_as_the_ticket_owner(self) -> None:
        user, _, task = seed_teammate_task()

        name, email = StepContext.identity_of(task.assignee_user, fallback='Tunde')

        self.assertEqual(email, user.email)
        self.assertTrue(name)

    def test_should_fall_back_to_the_teammate_on_a_ticket_with_no_owner(self) -> None:
        from services.developer.implement.landing import COMMIT_EMAIL

        _, _, task = seed_teammate_task()
        task.assignee_user = None

        self.assertEqual(StepContext.identity_of(task.assignee_user, fallback='Tunde'), ('Tunde', COMMIT_EMAIL))
