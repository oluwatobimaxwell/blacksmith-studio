"""Tests for `StalePrRefreshService`.

The service exists because a missed `pull_request` webhook leaves a
done ticket's PR reading `open` forever, and the apprentice-facing
warning built on that never clears. What matters here is the recovery
and its restraint: it must correct a stale row, must not call GitHub
about rows that were confirmed recently, and must record that it
checked even when nothing changed — otherwise every run re-checks the
same PRs for as long as they stay legitimately open.
"""

from __future__ import annotations

from datetime import timedelta
from unittest import mock

from django.test import TestCase
from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APITestCase

from apps.github.models import PullRequest
from apps.github.models.pull_request import PullRequestStatus
from apps.github.services.stale_pr_refresh import StalePrRefreshService
from apps.sprints.models import Task, TaskStatus
from clients.github import GithubClientError, GithubPullRequest

from apps.github.tests._factories import make_project, make_sprint, make_task

STALE = StalePrRefreshService.STALE_AFTER + timedelta(minutes=5)


def _remote(*, state: str = 'open', merged: bool = False,
            draft: bool = False) -> GithubPullRequest:
    return GithubPullRequest(
        number=11, url='https://github.com/octo/repo/pull/11',
        title='add button', state=state, merged=merged, draft=draft,
        head_ref='TXN-001-add-button', head_sha='a' * 40, base_ref='main',
        merged_at=None, closed_at=None, updated_at=None,
    )


def _done_task_with_pr(
    *,
    link_pr_to_task: bool = True,
    status: str = PullRequestStatus.OPEN,
    confirmed_ago: timedelta = STALE,
    completed_ago: timedelta = timedelta(hours=1),
    task_status: str = TaskStatus.DONE,
) -> tuple[Task, PullRequest]:
    project = make_project(
        repo_full_name='octo/repo', github_installation_id=4242,
    )
    sprint = make_sprint(project)
    task = make_task(sprint)
    task.status = task_status
    task.github_branch = 'TXN-001-add-button'
    task.github_pr_number = 11
    task.completed_at = timezone.now() - completed_ago
    task.save(update_fields=[
        'status', 'github_branch', 'github_pr_number', 'completed_at',
    ])

    pr = PullRequest.objects.create(
        project=project,
        task=task if link_pr_to_task else None,
        pr_number=11,
        repo_full_name='octo/repo',
        head_branch='TXN-001-add-button',
        status=status,
    )
    # `updated_at` is auto_now, so the only way to age a row is to go
    # around the model layer.
    PullRequest.objects.filter(pk=pr.pk).update(
        updated_at=timezone.now() - confirmed_ago,
    )
    pr.refresh_from_db()
    return task, pr


class StalePrRefreshTests(TestCase):
    def setUp(self) -> None:
        patcher = mock.patch(
            'apps.github.services.stale_pr_refresh.'
            'GithubClient.for_installation',
        )
        self.mock_for_installation = patcher.start()
        self.addCleanup(patcher.stop)
        self.mock_client = mock.MagicMock()
        self.mock_for_installation.return_value = self.mock_client

    def test_should_correct_a_pr_that_merged_while_the_webhook_was_down(
        self,
    ) -> None:
        _, pr = _done_task_with_pr()
        self.mock_client.get_pull_request.return_value = _remote(
            state='closed', merged=True,
        )

        corrected = StalePrRefreshService().run()

        pr.refresh_from_db()
        self.assertEqual(corrected, 1)
        self.assertEqual(pr.status, PullRequestStatus.MERGED)
        self.assertIsNotNone(pr.merged_at)

    def test_should_record_the_check_on_a_pr_that_is_genuinely_open(
        self,
    ) -> None:
        # Without this the row stays stale by definition and every run
        # for the rest of time re-reads the same PR.
        _, pr = _done_task_with_pr()
        before = pr.updated_at
        self.mock_client.get_pull_request.return_value = _remote()

        corrected = StalePrRefreshService().run()

        pr.refresh_from_db()
        self.assertEqual(corrected, 0)
        self.assertEqual(pr.status, PullRequestStatus.OPEN)
        self.assertGreater(pr.updated_at, before)

    def test_should_not_call_github_about_a_recently_confirmed_pr(self) -> None:
        _done_task_with_pr(confirmed_ago=timedelta(minutes=1))

        StalePrRefreshService().run()

        self.mock_client.get_pull_request.assert_not_called()

    def test_should_ignore_work_that_has_not_reached_done(self) -> None:
        # An open PR on a ticket still in review is the ordinary case.
        _done_task_with_pr(task_status=TaskStatus.IN_REVIEW)

        StalePrRefreshService().run()

        self.mock_client.get_pull_request.assert_not_called()

    def test_should_ignore_a_pr_already_known_to_have_merged(self) -> None:
        _done_task_with_pr(status=PullRequestStatus.MERGED)

        StalePrRefreshService().run()

        self.mock_client.get_pull_request.assert_not_called()

    def test_should_ignore_work_finished_long_ago(self) -> None:
        # A ticket closed months back with an open PR is abandoned
        # work, not a missed delivery.
        _done_task_with_pr(
            completed_ago=StalePrRefreshService.MAX_AGE + timedelta(days=1),
        )

        StalePrRefreshService().run()

        self.mock_client.get_pull_request.assert_not_called()

    def test_should_find_a_pr_linked_by_number_without_the_fk(self) -> None:
        # The hand-linked case, which is also the case most likely to
        # have had no webhook wired up in the first place.
        _, pr = _done_task_with_pr(link_pr_to_task=False)
        self.mock_client.get_pull_request.return_value = _remote(
            state='closed', merged=True,
        )

        corrected = StalePrRefreshService().run()

        pr.refresh_from_db()
        self.assertEqual(corrected, 1)
        self.assertEqual(pr.status, PullRequestStatus.MERGED)

    def test_should_survive_github_refusing_the_read(self) -> None:
        _, pr = _done_task_with_pr()
        self.mock_client.get_pull_request.side_effect = GithubClientError(
            'boom',
        )

        corrected = StalePrRefreshService().run()

        pr.refresh_from_db()
        self.assertEqual(corrected, 0)
        self.assertEqual(pr.status, PullRequestStatus.OPEN)

    def test_should_skip_a_project_with_no_github_wiring(self) -> None:
        _, pr = _done_task_with_pr()
        project = pr.project
        project.github_installation_id = None
        project.save(update_fields=['github_installation_id'])

        StalePrRefreshService().run()

        self.mock_for_installation.assert_not_called()


class RefreshForTaskTests(TestCase):
    """The on-demand path: one ticket, no staleness gate. The person
    clicking the banner's re-check button is the evidence the API
    call is worth making, so a recently-confirmed row is re-read
    anyway."""

    def setUp(self) -> None:
        patcher = mock.patch(
            'apps.github.services.stale_pr_refresh.'
            'GithubClient.for_installation',
        )
        self.mock_for_installation = patcher.start()
        self.addCleanup(patcher.stop)
        self.mock_client = mock.MagicMock()
        self.mock_for_installation.return_value = self.mock_client
        self.service = StalePrRefreshService()

    def test_should_re_read_a_recently_confirmed_pr_on_demand(self) -> None:
        _, pr = _done_task_with_pr(confirmed_ago=timedelta(seconds=0))
        self.mock_client.get_pull_request.return_value = _remote(
            state='closed', merged=True,
        )

        refreshed = self.service.refresh_for_task(pr.task)

        self.assertEqual(refreshed.status, PullRequestStatus.MERGED)
        pr.refresh_from_db()
        self.assertEqual(pr.status, PullRequestStatus.MERGED)

    def test_should_answer_none_for_a_task_with_no_linked_pr(self) -> None:
        task, _ = _done_task_with_pr()
        task.github_pr_number = None
        task.github_branch = ''
        task.save(update_fields=['github_pr_number', 'github_branch'])
        PullRequest.objects.all().delete()

        self.assertIsNone(self.service.refresh_for_task(task))
        self.mock_client.get_pull_request.assert_not_called()


class RefreshPrEndpointTests(APITestCase):
    """POST /api/tasks/{id}/pr/refresh/ — the banner's re-check
    button. Returns the task in the same shape the board reads, so
    the caller can watch `pull_request_status` flip."""

    def setUp(self) -> None:
        patcher = mock.patch(
            'apps.github.services.stale_pr_refresh.'
            'GithubClient.for_installation',
        )
        self.mock_for_installation = patcher.start()
        self.addCleanup(patcher.stop)
        self.mock_client = mock.MagicMock()
        self.mock_for_installation.return_value = self.mock_client

    def _url(self, task: Task) -> str:
        return reverse('task-refresh-pr', args=[task.pk])

    def test_should_settle_the_merge_question_on_demand(self) -> None:
        task, pr = _done_task_with_pr(confirmed_ago=timedelta(seconds=0))
        self.client.force_authenticate(task.sprint.project.user)
        self.mock_client.get_pull_request.return_value = _remote(
            state='closed', merged=True,
        )

        response = self.client.post(self._url(task))

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['pull_request_status'], 'merged')
        pr.refresh_from_db()
        self.assertEqual(pr.status, PullRequestStatus.MERGED)

    def test_should_404_a_task_with_nothing_to_refresh(self) -> None:
        task, _ = _done_task_with_pr()
        task.github_pr_number = None
        task.github_branch = ''
        task.save(update_fields=['github_pr_number', 'github_branch'])
        PullRequest.objects.all().delete()
        self.client.force_authenticate(task.sprint.project.user)

        response = self.client.post(self._url(task))

        self.assertEqual(response.status_code, 404)
        self.assertEqual(response.data['code'], 'not_linked')
