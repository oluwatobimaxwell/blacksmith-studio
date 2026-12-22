"""Behaviour for `ProjectDashboardService` and the dashboard action.

Service tests seed one project inside a fixed August 2026 window and
assert each group's figures from the rows they should count, and
only those. View tests cover the envelope, the default window, the
range guards and cross-tenant isolation.
"""

from __future__ import annotations

from datetime import date, datetime, timedelta

from django.test import TestCase
from django.utils import timezone
from django.utils.timezone import localdate
from rest_framework.test import APITestCase

from apps.github.models import (
    PullRequest,
    PullRequestStatus,
    ReviewResult,
    ReviewRound,
)
from apps.projects.services import ProjectDashboardQuery, ProjectDashboardService
from apps.sprints.__tests__.factories import make_project, make_user
from apps.sprints.models import (
    Sprint,
    SprintEvent,
    SprintEventAction,
    SprintStatus,
    Task,
    TaskStatus,
    TaskStatusChange,
)
from apps.users.models import CustomUser

WINDOW_FROM = date(2026, 8, 1)
WINDOW_TO = date(2026, 8, 31)


def _at(year: int, month: int, day: int, hour: int = 12) -> datetime:
    return timezone.make_aware(datetime(year, month, day, hour))


def _sprint(
    project, *, number: int, status: str = SprintStatus.COMPLETED,
    start: date, end: date, completed_at: datetime | None = None,
) -> Sprint:
    return Sprint.objects.create(
        project=project, number=number, code=f'S{number}', name=f'Sprint {number}',
        status=status, start_date=start, end_date=end, completed_at=completed_at,
    )


def _task(
    sprint: Sprint, *, status: str = TaskStatus.DONE,
    created_at: datetime | None = None, completed_at: datetime | None = None,
) -> Task:
    task = Task.objects.create(sprint=sprint, title='Ticket', status=status)
    fields = {}
    if created_at is not None:
        fields['created_at'] = created_at
    if completed_at is not None:
        fields['completed_at'] = completed_at
    if fields:
        Task.objects.filter(id=task.id).update(**fields)
        task.refresh_from_db()
    return task


def _moved(task: Task, when: datetime, *, from_status: str, to_status: str) -> SprintEvent:
    event = SprintEvent.objects.create(
        sprint=task.sprint, task=task,
        action=SprintEventAction.TASK_STATUS_CHANGED,
        payload={'from': from_status, 'to': to_status},
    )
    SprintEvent.objects.filter(id=event.id).update(created_at=when)
    return event


def _logged(task: Task, when: datetime, *, to_status: str, from_status: str = '') -> TaskStatusChange:
    return TaskStatusChange.objects.create(task=task, from_status=from_status, to_status=to_status, changed_at=when)


def _started(task: Task, when: datetime) -> SprintEvent:
    return _moved(task, when, from_status=TaskStatus.TODO, to_status=TaskStatus.IN_PROGRESS)


def _pr(
    project, *, number: int, opened: datetime, merged: datetime | None = None,
    status: str | None = None,
) -> PullRequest:
    return PullRequest.objects.create(
        project=project, pr_number=number, repo_full_name='acme/atlas',
        head_branch=f'feat/{number}',
        status=status or (PullRequestStatus.MERGED if merged else PullRequestStatus.OPEN),
        opened_at=opened, merged_at=merged,
    )


def _round(pr: PullRequest, *, result: str, posted_at: datetime) -> ReviewRound:
    return ReviewRound.objects.create(
        pull_request=pr, commit_sha=f'{pr.pr_number:03d}{posted_at.timestamp():.0f}'[:40],
        posted_at=posted_at, result=result,
    )


class ProjectDashboardServiceTests(TestCase):
    def setUp(self) -> None:
        self.user = make_user()
        self.project = make_project(self.user)

    def _build(self, date_from: date = WINDOW_FROM, date_to: date = WINDOW_TO):
        return ProjectDashboardService().build(
            query=ProjectDashboardQuery(
                project=self.project, date_from=date_from, date_to=date_to,
            ),
        )

    # ── delivery ─────────────────────────────────────────────────────

    def test_should_count_sprints_completed_inside_the_window(self) -> None:
        _sprint(self.project, number=1, start=date(2026, 7, 1), end=date(2026, 7, 14),
                completed_at=_at(2026, 7, 20))
        _sprint(self.project, number=2, status=SprintStatus.ARCHIVED,
                start=date(2026, 7, 20), end=date(2026, 8, 3), completed_at=_at(2026, 8, 10))
        _sprint(self.project, number=3, status=SprintStatus.ACTIVE,
                start=date(2026, 8, 4), end=date(2026, 8, 18))
        self.assertEqual(self._build().delivery.sprints_completed, 1)

    def test_should_count_tasks_shipped_by_completed_at(self) -> None:
        sprint = _sprint(self.project, number=1, start=date(2026, 7, 20), end=date(2026, 8, 10))
        _task(sprint, completed_at=_at(2026, 8, 5))
        _task(sprint, completed_at=_at(2026, 7, 30))
        _task(sprint, status=TaskStatus.CANCELLED, completed_at=_at(2026, 8, 6))
        _task(sprint, status=TaskStatus.IN_PROGRESS)
        self.assertEqual(self._build().delivery.tasks_shipped, 1)

    def test_should_report_velocity_per_live_sprint_in_order(self) -> None:
        _sprint(self.project, number=1, start=date(2026, 7, 1), end=date(2026, 7, 14),
                completed_at=_at(2026, 7, 14))
        overlapping = _sprint(self.project, number=2, start=date(2026, 7, 20), end=date(2026, 8, 3),
                              completed_at=_at(2026, 8, 3))
        active = _sprint(self.project, number=3, status=SprintStatus.ACTIVE,
                         start=date(2026, 8, 4), end=date(2026, 8, 18))
        _sprint(self.project, number=4, status=SprintStatus.PLANNED,
                start=date(2026, 8, 19), end=date(2026, 9, 2))
        for _ in range(3):
            _task(overlapping, completed_at=_at(2026, 8, 1))
        _task(overlapping, completed_at=_at(2026, 7, 28))
        _task(overlapping, status=TaskStatus.TODO)
        _task(overlapping, status=TaskStatus.DRAFT)
        _task(overlapping, status=TaskStatus.CANCELLED)
        _task(active, status=TaskStatus.IN_PROGRESS)

        delivery = self._build().delivery
        velocity = delivery.velocity

        self.assertEqual([v.number for v in velocity], [2, 3])
        # Five planned; four done, of which three inside the window.
        self.assertEqual((velocity[0].planned, velocity[0].shipped), (5, 3))
        self.assertEqual((velocity[1].planned, velocity[1].shipped), (1, 0))
        self.assertEqual(velocity[1].status, SprintStatus.ACTIVE)
        self.assertEqual(delivery.tasks_planned, 6)

    def test_should_leave_out_archived_and_empty_sprints(self) -> None:
        # Archived before the window, though planned to run into it.
        shelved = _sprint(self.project, number=1, status=SprintStatus.ARCHIVED,
                          start=date(2026, 7, 20), end=date(2026, 8, 5))
        Sprint.objects.filter(id=shelved.id).update(archived_at=_at(2026, 7, 30))
        _task(shelved, status=TaskStatus.TODO)
        # Archived inside the window, but only drafts: nothing planned.
        drafts = _sprint(self.project, number=2, status=SprintStatus.ARCHIVED,
                         start=date(2026, 8, 1), end=date(2026, 8, 14))
        Sprint.objects.filter(id=drafts.id).update(archived_at=_at(2026, 8, 10))
        _task(drafts, status=TaskStatus.DRAFT)
        # Archived inside the window with real scope: still a bar.
        kept = _sprint(self.project, number=3, status=SprintStatus.ARCHIVED,
                       start=date(2026, 8, 1), end=date(2026, 8, 14))
        Sprint.objects.filter(id=kept.id).update(archived_at=_at(2026, 8, 10))
        _task(kept, status=TaskStatus.TODO)

        self.assertEqual([v.number for v in self._build().delivery.velocity], [3])

    def test_should_judge_a_finished_sprint_by_when_it_completed(self) -> None:
        # Planned to run into the window but wrapped up before it.
        early = _sprint(self.project, number=1, start=date(2026, 7, 20), end=date(2026, 8, 5),
                        completed_at=_at(2026, 7, 30))
        _task(early, completed_at=_at(2026, 7, 29))
        self.assertEqual(self._build().delivery.velocity, ())
        self.assertEqual(self._build().delivery.tasks_shipped, 0)

    def test_should_cap_velocity_at_the_twelve_newest_sprints(self) -> None:
        for n in range(1, 15):
            start = date(2026, 8, 1) + timedelta(days=n)
            sprint = _sprint(self.project, number=n, start=start, end=start + timedelta(days=1))
            _task(sprint, status=TaskStatus.TODO)
        delivery = self._build().delivery
        self.assertEqual(len(delivery.velocity), 12)
        self.assertEqual([v.number for v in delivery.velocity], list(range(3, 15)))
        # The planned total covers every live sprint, not only the bars.
        self.assertEqual(delivery.tasks_planned, 14)

    # ── code ─────────────────────────────────────────────────────────

    def test_should_count_prs_by_their_own_timestamps(self) -> None:
        _pr(self.project, number=1, opened=_at(2026, 7, 25), merged=_at(2026, 8, 2))
        _pr(self.project, number=2, opened=_at(2026, 8, 10))
        _pr(self.project, number=3, opened=_at(2026, 8, 12), merged=_at(2026, 9, 1))
        code = self._build().code
        self.assertEqual((code.prs_opened, code.prs_merged), (2, 1))

    def test_should_fold_pending_and_incomplete_reviews_together(self) -> None:
        pr = _pr(self.project, number=1, opened=_at(2026, 8, 1))
        for i, result in enumerate([
            ReviewResult.APPROVED, ReviewResult.APPROVED, ReviewResult.CHANGES_REQUESTED,
            ReviewResult.PENDING, ReviewResult.INCOMPLETE,
        ]):
            _round(pr, result=result, posted_at=_at(2026, 8, 2 + i))
        _round(pr, result=ReviewResult.APPROVED, posted_at=_at(2026, 7, 2))
        outcomes = self._build().code.review_outcomes
        self.assertEqual(
            (outcomes.approved, outcomes.changes_requested, outcomes.pending_or_incomplete),
            (2, 1, 2),
        )

    # ── flow ─────────────────────────────────────────────────────────

    def test_should_measure_cycle_time_from_the_first_start_event(self) -> None:
        sprint = _sprint(self.project, number=1, start=date(2026, 8, 1), end=date(2026, 8, 14))
        started = _task(sprint, created_at=_at(2026, 8, 1, 0), completed_at=_at(2026, 8, 4, 0))
        _started(started, _at(2026, 8, 2, 0))
        _started(started, _at(2026, 8, 3, 0))
        _task(sprint, created_at=_at(2026, 8, 1, 0), completed_at=_at(2026, 8, 2, 0))

        cycle = self._build().flow.cycle_time

        self.assertEqual(cycle.sample_size, 2)
        self.assertEqual(cycle.median_hours, 36.0)
        self.assertEqual(cycle.p90_hours, 48.0)

    def test_should_report_no_cycle_time_without_samples(self) -> None:
        cycle = self._build().flow.cycle_time
        self.assertEqual((cycle.median_hours, cycle.p90_hours, cycle.sample_size), (None, None, 0))

    def test_should_fold_walkthrough_into_in_review_for_work_in_progress(self) -> None:
        sprint = _sprint(self.project, number=7, status=SprintStatus.ACTIVE,
                         start=date(2026, 8, 4), end=date(2026, 8, 18))
        for status in [
            TaskStatus.TODO, TaskStatus.TODO, TaskStatus.IN_PROGRESS, TaskStatus.IN_REVIEW,
            TaskStatus.WALKTHROUGH, TaskStatus.BLOCKED, TaskStatus.DONE,
        ]:
            _task(sprint, status=status)

        wip = self._build().flow.wip

        self.assertIsNotNone(wip)
        self.assertEqual(wip.active_sprints, 1)
        self.assertEqual((wip.todo, wip.in_progress, wip.in_review, wip.blocked), (2, 1, 2, 1))

    def test_should_count_work_in_progress_across_every_active_sprint(self) -> None:
        first = _sprint(self.project, number=7, status=SprintStatus.ACTIVE,
                        start=date(2026, 8, 4), end=date(2026, 8, 18))
        second = _sprint(self.project, number=8, status=SprintStatus.ACTIVE,
                         start=date(2026, 8, 11), end=date(2026, 8, 25))
        _task(first, status=TaskStatus.IN_PROGRESS)
        _task(second, status=TaskStatus.IN_PROGRESS)
        _task(second, status=TaskStatus.TODO)

        wip = self._build().flow.wip

        self.assertEqual(wip.active_sprints, 2)
        self.assertEqual((wip.todo, wip.in_progress), (1, 2))

    def test_should_report_no_work_in_progress_without_an_active_sprint(self) -> None:
        _sprint(self.project, number=1, start=date(2026, 7, 1), end=date(2026, 7, 14))
        self.assertIsNone(self._build().flow.wip)

    def test_should_measure_time_in_each_status_from_the_status_history(self) -> None:
        sprint = _sprint(self.project, number=1, start=date(2026, 8, 1), end=date(2026, 8, 14))
        quick = _task(sprint, status=TaskStatus.IN_REVIEW, created_at=_at(2026, 8, 3, 0))
        _logged(quick, _at(2026, 8, 3, 0), to_status=TaskStatus.TODO)
        _logged(quick, _at(2026, 8, 3, 10), from_status=TaskStatus.TODO, to_status=TaskStatus.IN_PROGRESS)
        _logged(quick, _at(2026, 8, 3, 14), from_status=TaskStatus.IN_PROGRESS, to_status=TaskStatus.IN_REVIEW)
        slow = _task(sprint, status=TaskStatus.IN_REVIEW, created_at=_at(2026, 8, 4, 0))
        _logged(slow, _at(2026, 8, 4, 0), to_status=TaskStatus.TODO)
        _logged(slow, _at(2026, 8, 4, 2), from_status=TaskStatus.TODO, to_status=TaskStatus.IN_PROGRESS)
        _logged(slow, _at(2026, 8, 4, 22), from_status=TaskStatus.IN_PROGRESS, to_status=TaskStatus.IN_REVIEW)

        stages = {stage.status: stage for stage in self._build().flow.stage_time}

        self.assertEqual(list(stages), [TaskStatus.TODO, TaskStatus.IN_PROGRESS])
        self.assertEqual((stages[TaskStatus.TODO].median_hours, stages[TaskStatus.TODO].p90_hours), (6.0, 10.0))
        self.assertEqual(stages[TaskStatus.IN_PROGRESS].sample_size, 2)
        self.assertEqual(stages[TaskStatus.IN_PROGRESS].median_hours, 12.0)

    def test_should_count_a_stay_only_when_it_ended_inside_the_window(self) -> None:
        sprint = _sprint(self.project, number=1, start=date(2026, 7, 1), end=date(2026, 7, 14))
        task = _task(sprint, status=TaskStatus.IN_REVIEW, created_at=_at(2026, 7, 2, 0))
        _logged(task, _at(2026, 7, 2, 4), from_status=TaskStatus.TODO, to_status=TaskStatus.IN_PROGRESS)
        _logged(task, _at(2026, 8, 2, 4), from_status=TaskStatus.IN_PROGRESS, to_status=TaskStatus.IN_REVIEW)

        stages = self._build().flow.stage_time

        self.assertEqual([(s.status, s.median_hours) for s in stages], [(TaskStatus.IN_PROGRESS, 744.0)])

    def test_should_leave_done_out_of_time_in_each_status(self) -> None:
        sprint = _sprint(self.project, number=1, start=date(2026, 8, 1), end=date(2026, 8, 14))
        task = _task(sprint, status=TaskStatus.IN_REVIEW, created_at=_at(2026, 8, 3, 0))
        _logged(task, _at(2026, 8, 3, 0), to_status=TaskStatus.TODO)
        _logged(task, _at(2026, 8, 3, 6), from_status=TaskStatus.TODO, to_status=TaskStatus.DONE)
        _logged(task, _at(2026, 8, 5, 6), from_status=TaskStatus.DONE, to_status=TaskStatus.IN_REVIEW)

        self.assertEqual([s.status for s in self._build().flow.stage_time], [TaskStatus.TODO])

    def test_should_leave_out_a_stay_whose_start_is_not_on_record(self) -> None:
        sprint = _sprint(self.project, number=1, start=date(2026, 8, 1), end=date(2026, 8, 14))
        task = _task(sprint, status=TaskStatus.IN_REVIEW, created_at=_at(2026, 8, 3, 0))
        _logged(task, _at(2026, 8, 5, 0), from_status=TaskStatus.IN_PROGRESS, to_status=TaskStatus.IN_REVIEW)

        self.assertEqual(self._build().flow.stage_time, ())

    def test_should_gap_fill_daily_throughput(self) -> None:
        sprint = _sprint(self.project, number=1, start=date(2026, 8, 1), end=date(2026, 8, 14))
        twice = _task(sprint, status=TaskStatus.IN_PROGRESS)
        _started(twice, _at(2026, 8, 3, 9))
        _started(twice, _at(2026, 8, 3, 15))
        _started(_task(sprint, status=TaskStatus.IN_PROGRESS), _at(2026, 8, 3, 10))
        _task(sprint, completed_at=_at(2026, 8, 5))
        _pr(self.project, number=1, opened=_at(2026, 8, 1), merged=_at(2026, 8, 7))

        result = self._build(date(2026, 8, 1), date(2026, 8, 10))
        points = {p.bucket: p for p in result.flow.throughput}

        self.assertEqual(result.granularity, 'day')
        self.assertEqual(len(points), 10)
        self.assertEqual(points[date(2026, 8, 3)].tasks_started, 2)
        self.assertEqual(points[date(2026, 8, 5)].tasks_shipped, 1)
        self.assertEqual(points[date(2026, 8, 7)].prs_merged, 1)
        self.assertEqual(
            (points[date(2026, 8, 9)].tasks_started, points[date(2026, 8, 9)].tasks_shipped,
             points[date(2026, 8, 9)].prs_merged),
            (0, 0, 0),
        )

    def test_should_use_monday_week_buckets_for_a_sixty_day_window(self) -> None:
        result = self._build(date(2026, 7, 1), date(2026, 8, 29))
        self.assertEqual(result.granularity, 'week')
        self.assertEqual(result.flow.throughput[0].bucket, date(2026, 6, 29))
        self.assertTrue(all(p.bucket.weekday() == 0 for p in result.flow.throughput))

    # ── isolation ────────────────────────────────────────────────────

    def test_should_ignore_other_projects(self) -> None:
        other = make_project(make_user('other@example.com'))
        sprint = _sprint(other, number=1, status=SprintStatus.ACTIVE,
                         start=date(2026, 8, 1), end=date(2026, 8, 14), completed_at=_at(2026, 8, 9))
        _task(sprint, completed_at=_at(2026, 8, 5))
        _pr(other, number=1, opened=_at(2026, 8, 1), merged=_at(2026, 8, 7))

        result = self._build()

        self.assertEqual(result.delivery.sprints_completed, 0)
        self.assertEqual(result.delivery.tasks_shipped, 0)
        self.assertEqual(result.code.prs_merged, 0)
        self.assertIsNone(result.flow.wip)


class ProjectDashboardViewTests(APITestCase):
    def setUp(self) -> None:
        self.user = make_user()
        self.project = make_project(self.user)
        self.client.force_authenticate(user=self.user)

    def _url(self) -> str:
        return f'/api/projects/{self.project.id}/dashboard/'

    def test_should_return_the_four_groups(self) -> None:
        r = self.client.get(self._url(), {'date_from': '2026-08-01', 'date_to': '2026-08-31'})
        self.assertEqual(r.status_code, 200)
        self.assertEqual(
            set(r.data), {'date_from', 'date_to', 'granularity', 'delivery', 'code', 'flow', 'deploys'},
        )
        self.assertIsNone(r.data['deploys'])
        self.assertEqual(r.data['granularity'], 'day')
        self.assertEqual(len(r.data['flow']['throughput']), 31)
        self.assertIsNone(r.data['flow']['wip'])

    def test_should_default_to_the_trailing_thirty_days(self) -> None:
        r = self.client.get(self._url())
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.data['date_to'], localdate().isoformat())
        self.assertEqual(
            r.data['date_from'], (localdate() - timedelta(days=29)).isoformat(),
        )

    def test_should_reject_an_inverted_range(self) -> None:
        r = self.client.get(self._url(), {'date_from': '2026-08-31', 'date_to': '2026-08-01'})
        self.assertEqual(r.status_code, 400)

    def test_should_reject_a_range_over_three_years(self) -> None:
        r = self.client.get(self._url(), {'date_from': '2022-01-01', 'date_to': '2026-08-01'})
        self.assertEqual(r.status_code, 400)

    def test_should_404_for_other_users_project(self) -> None:
        intruder = CustomUser.objects.create_user(email='other@example.com', password='x')
        self.client.force_authenticate(user=intruder)
        r = self.client.get(self._url())
        self.assertEqual(r.status_code, 404)

    def test_should_reject_anonymous_callers(self) -> None:
        self.client.force_authenticate(user=None)
        r = self.client.get(self._url())
        self.assertIn(r.status_code, (401, 403))
