from __future__ import annotations

from django.utils import timezone
from rest_framework.test import APITestCase

from apps.github.models import PullRequest, ReviewResult, ReviewRound
from apps.github.services.pull_request_service import PullRequestService

from apps.github.tests._factories import make_project, make_sprint, make_task


class GetOrCreatePRTests(APITestCase):
    def test_creates_pr_for_new_number(self) -> None:
        project = make_project(repo_full_name='octo/repo')
        pr = PullRequestService.get_or_create(
            project=project, pr_number=3, head_branch='feat/a',
        )
        self.assertEqual(pr.pr_number, 3)
        self.assertEqual(pr.repo_full_name, 'octo/repo')
        self.assertEqual(pr.head_branch, 'feat/a')

    def test_idempotent(self) -> None:
        project = make_project()
        PullRequestService.get_or_create(project=project, pr_number=3)
        PullRequestService.get_or_create(project=project, pr_number=3)
        self.assertEqual(PullRequest.objects.count(), 1)

    def test_links_task_via_branch(self) -> None:
        project = make_project()
        sprint = make_sprint(project, code='TXN')
        task = make_task(sprint, code='TXN-001')
        pr = PullRequestService.get_or_create(
            project=project, pr_number=5, head_branch='TXN-001-add-button',
        )
        self.assertEqual(pr.task, task)


    def test_links_the_task_it_was_opened_for(self) -> None:
        project = make_project()
        task = make_task(make_sprint(project, code='TXN'), code='TXN-001')

        pr = PullRequestService.get_or_create(
            project=project, pr_number=6, head_branch='some-branch', task=task,
        )

        self.assertEqual(pr.task, task)

    def test_links_a_row_first_seen_before_its_task_was_known(self) -> None:
        project = make_project()
        task = make_task(make_sprint(project, code='TXN'), code='TXN-001')
        PullRequestService.get_or_create(project=project, pr_number=7, head_branch='unknown')

        pr = PullRequestService.get_or_create(project=project, pr_number=7, task=task)

        self.assertEqual(pr.task, task)
        self.assertEqual(pr.head_branch, 'unknown')


class ApplyReviewRoundTests(APITestCase):
    def setUp(self) -> None:
        project = make_project()
        self.pr = PullRequestService.get_or_create(project=project, pr_number=1)

    def test_creates_round(self) -> None:
        PullRequestService.apply_review_round(
            self.pr,
            commit_sha='a' * 40,
            model='openai/gpt-4o-mini',
            findings_total=2,
            findings_by_severity={'high': 1, 'medium': 1},
            mention_triggered=False,
            posted_at=timezone.now(),
        )
        self.assertEqual(ReviewRound.objects.count(), 1)
        self.pr.refresh_from_db()
        self.assertEqual(self.pr.head_sha, 'a' * 40)

    def test_idempotent_on_same_sha(self) -> None:
        for _ in range(2):
            PullRequestService.apply_review_round(
                self.pr,
                commit_sha='b' * 40,
                model='m',
                findings_total=1,
                findings_by_severity={'high': 1},
                mention_triggered=False,
                posted_at=timezone.now(),
            )
        self.assertEqual(ReviewRound.objects.count(), 1)

    def test_stamps_result_when_provided(self) -> None:
        PullRequestService.apply_review_round(
            self.pr,
            commit_sha='c' * 40,
            model='m',
            findings_total=0,
            findings_by_severity={},
            mention_triggered=False,
            posted_at=timezone.now(),
            result=ReviewResult.APPROVED,
        )
        self.assertEqual(
            ReviewRound.objects.get().result, ReviewResult.APPROVED,
        )

    def test_upsert_updates_result_across_calls(self) -> None:
        # First round on the sha lands as changes_requested; a later
        # call with the same sha (rare — usually one round per sha)
        # should overwrite. Sanity-check the upsert semantics.
        PullRequestService.apply_review_round(
            self.pr, commit_sha='d' * 40, model='m',
            findings_total=1, findings_by_severity={'high': 1},
            mention_triggered=False, posted_at=timezone.now(),
            result=ReviewResult.CHANGES_REQUESTED,
        )
        PullRequestService.apply_review_round(
            self.pr, commit_sha='d' * 40, model='m',
            findings_total=0, findings_by_severity={},
            mention_triggered=False, posted_at=timezone.now(),
            result=ReviewResult.APPROVED,
        )
        self.assertEqual(ReviewRound.objects.count(), 1)
        self.assertEqual(
            ReviewRound.objects.get().result, ReviewResult.APPROVED,
        )
