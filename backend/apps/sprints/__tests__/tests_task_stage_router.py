"""Moving a ticket through QA and design review as each check is passed."""

from __future__ import annotations

from django.test import TestCase

from apps.sprints.models import QaCaseResult, TaskDomain, TaskStatus
from apps.sprints.services.__tests__._factories import actor_for, seed_teammate_task
from apps.sprints.services.checks.design_review_service import DesignReviewService
from apps.sprints.services.checks.qa_checklist_service import QaChecklistService
from apps.sprints.services.tasks.task_stage_router import TaskStageRouter


class TaskStageRouterTests(TestCase):
    def setUp(self) -> None:
        self.user, self.project, self.task = seed_teammate_task()
        self.router = TaskStageRouter()

    def _project(self, **fields) -> None:
        type(self.project).objects.filter(pk=self.project.pk).update(**fields)
        self._status(self.task.status)

    def _status(self, status: str) -> None:
        type(self.task).objects.filter(pk=self.task.pk).update(status=status)
        self.task = type(self.task).objects.select_related('sprint__project').get(pk=self.task.pk)

    def test_should_send_an_approved_ticket_to_qa_where_it_applies(self) -> None:
        self._project(qa_enabled=True)
        self._status(TaskStatus.IN_REVIEW)

        self.router.after_review(self.task, approved=True)

        self.task.refresh_from_db()
        self.assertEqual(self.task.status, TaskStatus.QA)

    def test_should_send_it_to_design_review_when_there_is_no_qa(self) -> None:
        self._project(design_review_enabled=True)
        type(self.task).objects.filter(pk=self.task.pk).update(domain=TaskDomain.FRONTEND)
        self._status(TaskStatus.IN_REVIEW)

        self.router.after_review(self.task, approved=True)

        self.task.refresh_from_db()
        self.assertEqual(self.task.status, TaskStatus.DESIGN_REVIEW)

    def test_should_leave_it_in_review_when_no_check_applies_or_the_review_asked_for_changes(self) -> None:
        self._status(TaskStatus.IN_REVIEW)
        self.router.after_review(self.task, approved=True)
        self._project(qa_enabled=True)
        self.router.after_review(self.task, approved=False)

        self.task.refresh_from_db()
        self.assertEqual(self.task.status, TaskStatus.IN_REVIEW)

    def test_should_send_every_ticket_in_review_on_the_approved_pull_request_on_to_its_own_check(self) -> None:
        self._project(qa_enabled=True)
        Task = type(self.task)
        Task.objects.filter(pk=self.task.pk).update(status=TaskStatus.IN_REVIEW, github_pr_number=12)
        other = Task.objects.create(sprint=self.task.sprint, title='Show the reviews', status=TaskStatus.IN_REVIEW, github_pr_number=12, assignee_agent_slug='tunde')
        elsewhere = Task.objects.create(sprint=self.task.sprint, title='Other work', status=TaskStatus.IN_REVIEW, github_pr_number=13)
        self.task = Task.objects.select_related('sprint__project').get(pk=self.task.pk)

        self.router.after_review(self.task, approved=True)

        statuses = dict(Task.objects.filter(pk__in=[self.task.pk, other.pk, elsewhere.pk]).values_list('pk', 'status'))
        self.assertEqual(statuses, {self.task.pk: TaskStatus.QA, other.pk: TaskStatus.QA, elsewhere.pk: TaskStatus.IN_REVIEW})

    def test_should_move_on_to_design_review_once_every_case_passed(self) -> None:
        self._project(qa_enabled=True, design_review_enabled=True)
        type(self.task).objects.filter(pk=self.task.pk).update(domain=TaskDomain.FRONTEND)
        self._status(TaskStatus.QA)
        service = QaChecklistService()
        first, second = service.add(self.task, title='Saves'), service.add(self.task, title='Loads')

        service.mark(first, result=QaCaseResult.PASSED, user=self.user)
        self.task.refresh_from_db()
        self.assertEqual(self.task.status, TaskStatus.QA)
        service.mark(second, result=QaCaseResult.PASSED, user=self.user)

        self.task.refresh_from_db()
        self.assertEqual(self.task.status, TaskStatus.DESIGN_REVIEW)

    def test_should_send_it_back_to_work_when_the_design_needs_changes(self) -> None:
        self._project(design_review_enabled=True)
        type(self.task).objects.filter(pk=self.task.pk).update(domain=TaskDomain.FRONTEND)
        self._status(TaskStatus.DESIGN_REVIEW)

        DesignReviewService().review(self.task, result='changes_requested', note='More space.', user=self.user)

        self.task.refresh_from_db()
        self.assertEqual(self.task.status, TaskStatus.IN_PROGRESS)

    def test_should_keep_an_approved_design_waiting_to_be_accepted(self) -> None:
        self._project(design_review_enabled=True)
        type(self.task).objects.filter(pk=self.task.pk).update(domain=TaskDomain.FRONTEND)
        self._status(TaskStatus.DESIGN_REVIEW)

        DesignReviewService().review(self.task, result='approved', user=self.user)

        self.task.refresh_from_db()
        self.assertEqual(self.task.status, TaskStatus.DESIGN_REVIEW)

    def test_should_take_a_ticket_out_of_a_check_when_the_teammate_has_more_to_do(self) -> None:
        self._status(TaskStatus.QA)

        self.router.back_to_work(self.task)

        self.task.refresh_from_db()
        self.assertEqual(self.task.status, TaskStatus.IN_PROGRESS)


class StageEntryGateTests(TestCase):
    """Moving a ticket into QA or design review by hand only once the checks before them are passed."""

    def setUp(self) -> None:
        from django.utils import timezone

        from apps.github.models import PullRequest, ReviewResult, ReviewRound

        self.user, self.project, self.task = seed_teammate_task()
        type(self.project).objects.filter(pk=self.project.pk).update(qa_enabled=True, design_review_enabled=True)
        type(self.task).objects.filter(pk=self.task.pk).update(
            domain=TaskDomain.FRONTEND, status=TaskStatus.IN_REVIEW, github_branch='feat/x', github_pr_number=11,
        )
        self.task.refresh_from_db()
        self.pr = PullRequest.objects.create(
            project=self.project, task=self.task, pr_number=11, repo_full_name='acme/atlas', head_branch='feat/x',
        )
        self._round = lambda result: ReviewRound.objects.create(
            pull_request=self.pr, commit_sha='a' * 40, posted_at=timezone.now(), result=result,
        )
        self.APPROVED, self.CHANGES = ReviewResult.APPROVED, ReviewResult.CHANGES_REQUESTED

    def _move(self, status: str):
        from apps.sprints.services.tasks.task_service import TaskService

        return TaskService().set_task_status(actor=actor_for(self.user), task=self.task, status=status)

    def test_should_refuse_qa_before_the_code_review_approves(self) -> None:
        from apps.sprints.services import TaskMutationError

        self._round(self.CHANGES)

        with self.assertRaisesMessage(TaskMutationError, 'The code review has to approve the work'):
            self._move(TaskStatus.QA)

    def test_should_allow_qa_once_the_code_review_approved(self) -> None:
        self._round(self.APPROVED)

        self.assertEqual(self._move(TaskStatus.QA).status, TaskStatus.QA)

    def test_should_refuse_design_review_until_every_case_passed(self) -> None:
        from apps.sprints.services import TaskMutationError

        self._round(self.APPROVED)
        QaChecklistService().add(self.task, title='Saves')

        with self.assertRaisesMessage(TaskMutationError, 'Every test case has to pass'):
            self._move(TaskStatus.DESIGN_REVIEW)

    def test_should_refuse_a_check_the_ticket_does_not_go_through(self) -> None:
        from apps.sprints.services import TaskMutationError

        type(self.task).objects.filter(pk=self.task.pk).update(needs_design_review=False)
        self.task.refresh_from_db()
        self._round(self.APPROVED)

        with self.assertRaisesMessage(TaskMutationError, "doesn't need a design review"):
            self._move(TaskStatus.DESIGN_REVIEW)

    def test_should_always_allow_moving_back(self) -> None:
        type(self.task).objects.filter(pk=self.task.pk).update(status=TaskStatus.QA)
        self.task.refresh_from_db()

        self.assertEqual(self._move(TaskStatus.IN_PROGRESS).status, TaskStatus.IN_PROGRESS)
