"""Tests for the sprint beat tasks — auto-start + overdue nudge."""

from __future__ import annotations

from datetime import date, timedelta

from django.test import TestCase
from django.utils import timezone

from apps.ai.__tests__._stand_in_team import StandInTeam
from apps.sprints.models import (
    Sprint, SprintEvent, SprintEventAction, SprintStatus, Task, TaskStatus,
)
from apps.sprints.tasks import auto_start_due_sprints, flag_overdue_sprints
from apps.sprints.__tests__.factories import make_project, make_user


def _make_planned_sprint(
    project, *, number=1, code='ATL', start_date=None, end_date=None,
):
    today = timezone.now().date()
    start = start_date or today
    end = end_date or (start + timedelta(days=14))
    return Sprint.objects.create(
        project=project, number=number, code=code, name=f'S{number}',
        status=SprintStatus.PLANNED,
        start_date=start, end_date=end,
    )


class AutoStartDueSprintsTests(StandInTeam, TestCase):
    def setUp(self) -> None:
        self.user = make_user()
        self.project = make_project(self.user)

    def test_should_start_a_planned_sprint_due_today(self) -> None:
        sprint = _make_planned_sprint(self.project)

        count = auto_start_due_sprints()

        self.assertEqual(count, 1)
        sprint.refresh_from_db()
        self.assertEqual(sprint.status, SprintStatus.ACTIVE)
        self.assertIsNotNone(sprint.started_at)

    def test_should_attribute_kickoff_to_adaeze(self) -> None:
        sprint = _make_planned_sprint(self.project)

        auto_start_due_sprints()

        event = SprintEvent.objects.get(
            sprint=sprint, action=SprintEventAction.SPRINT_STARTED,
        )
        self.assertEqual(event.actor_agent_slug, 'adaeze')
        self.assertEqual(event.actor_user_id, self.user.id)

    def test_should_skip_planned_sprints_not_yet_due(self) -> None:
        sprint = _make_planned_sprint(
            self.project,
            start_date=timezone.now().date() + timedelta(days=2),
        )

        count = auto_start_due_sprints()

        self.assertEqual(count, 0)
        sprint.refresh_from_db()
        self.assertEqual(sprint.status, SprintStatus.PLANNED)

    def test_should_start_alongside_a_sprint_already_active(self) -> None:
        Sprint.objects.create(
            project=self.project, number=1, code='ATL', name='Running',
            status=SprintStatus.ACTIVE,
            start_date=date(2026, 1, 1), end_date=date(2026, 1, 15),
        )
        due = _make_planned_sprint(
            self.project, number=2, code='ATL2',
        )

        count = auto_start_due_sprints()

        self.assertEqual(count, 1)
        due.refresh_from_db()
        self.assertEqual(due.status, SprintStatus.ACTIVE)

    def test_should_promote_every_due_sprint_on_a_project(self) -> None:
        today = timezone.now().date()
        earlier = _make_planned_sprint(
            self.project, number=1, code='ATL',
            start_date=today - timedelta(days=1),
        )
        later = _make_planned_sprint(
            self.project, number=2, code='ATL2', start_date=today,
        )

        count = auto_start_due_sprints()

        self.assertEqual(count, 2)
        earlier.refresh_from_db()
        later.refresh_from_db()
        self.assertEqual(earlier.status, SprintStatus.ACTIVE)
        self.assertEqual(later.status, SprintStatus.ACTIVE)

    def test_should_promote_across_independent_projects(self) -> None:
        other_user = make_user(email='other@example.com')
        other_project = make_project(other_user)
        s1 = _make_planned_sprint(self.project, number=1, code='ATL')
        s2 = _make_planned_sprint(other_project, number=1, code='OTH')

        count = auto_start_due_sprints()

        self.assertEqual(count, 2)
        s1.refresh_from_db()
        s2.refresh_from_db()
        self.assertEqual(s1.status, SprintStatus.ACTIVE)
        self.assertEqual(s2.status, SprintStatus.ACTIVE)

    def test_should_stamp_kickoff_em_note(self) -> None:
        sprint = _make_planned_sprint(self.project)

        auto_start_due_sprints()

        sprint.refresh_from_db()
        self.assertIn('is live', sprint.em_note.lower())
        self.assertEqual(sprint.em_note_set_by_agent, 'adaeze')

    def test_kickoff_note_should_name_the_focus_competency(self) -> None:
        sprint = _make_planned_sprint(self.project)
        sprint.focus_competency_slug = 'technical_depth'
        sprint.save(update_fields=['focus_competency_slug'])

        auto_start_due_sprints()

        sprint.refresh_from_db()
        self.assertIn('technical depth', sprint.em_note.lower())

    def test_should_not_overwrite_existing_em_note(self) -> None:
        sprint = _make_planned_sprint(self.project)
        sprint.em_note = 'Planning note from earlier.'
        sprint.em_note_set_by_agent = 'adaeze'
        sprint.save(update_fields=['em_note', 'em_note_set_by_agent'])

        auto_start_due_sprints()

        sprint.refresh_from_db()
        self.assertEqual(sprint.em_note, 'Planning note from earlier.')


def _make_active_sprint(
    project, *, number=1, code='ATL', start_date=None, end_date=None,
):
    today = timezone.now().date()
    start = start_date or (today - timedelta(days=15))
    end = end_date or (today - timedelta(days=1))
    sprint = Sprint.objects.create(
        project=project, number=number, code=code, name=f'S{number}',
        status=SprintStatus.ACTIVE,
        start_date=start, end_date=end,
    )
    sprint.started_at = timezone.now() - timedelta(days=15)
    sprint.save(update_fields=['started_at'])
    return sprint


class FlagOverdueSprintsTests(StandInTeam, TestCase):
    def setUp(self) -> None:
        self.user = make_user()
        self.project = make_project(self.user)

    def test_should_stamp_overdue_note_with_open_count(self) -> None:
        sprint = _make_active_sprint(self.project)
        Task.objects.create(sprint=sprint, title='A', status=TaskStatus.TODO)
        Task.objects.create(
            sprint=sprint, title='B', status=TaskStatus.IN_PROGRESS,
        )
        Task.objects.create(sprint=sprint, title='C', status=TaskStatus.DONE)

        flagged = flag_overdue_sprints()

        self.assertEqual(flagged, 1)
        sprint.refresh_from_db()
        self.assertIn('ran past', sprint.em_note.lower())
        self.assertIn('2 tasks', sprint.em_note)
        self.assertEqual(sprint.em_note_set_by_agent, 'adaeze')

    def test_should_say_all_shipped_when_no_open_tasks(self) -> None:
        sprint = _make_active_sprint(self.project)
        Task.objects.create(sprint=sprint, title='A', status=TaskStatus.DONE)

        flag_overdue_sprints()

        sprint.refresh_from_db()
        self.assertIn('every task shipped', sprint.em_note.lower())

    def test_should_skip_active_sprints_still_within_window(self) -> None:
        today = timezone.now().date()
        sprint = _make_active_sprint(
            self.project, end_date=today + timedelta(days=2),
        )

        flagged = flag_overdue_sprints()

        self.assertEqual(flagged, 0)
        sprint.refresh_from_db()
        self.assertEqual(sprint.em_note, '')

    def test_should_be_idempotent_across_runs(self) -> None:
        sprint = _make_active_sprint(self.project)
        Task.objects.create(sprint=sprint, title='A', status=TaskStatus.TODO)

        flag_overdue_sprints()
        first_count = SprintEvent.objects.filter(
            sprint=sprint, action=SprintEventAction.EM_NOTE_SET,
        ).count()
        flag_overdue_sprints()
        second_count = SprintEvent.objects.filter(
            sprint=sprint, action=SprintEventAction.EM_NOTE_SET,
        ).count()

        self.assertEqual(first_count, second_count)

    def test_should_skip_archived_or_completed_sprints(self) -> None:
        sprint = _make_active_sprint(self.project)
        sprint.status = SprintStatus.COMPLETED
        sprint.save(update_fields=['status'])

        flagged = flag_overdue_sprints()

        self.assertEqual(flagged, 0)
        sprint.refresh_from_db()
        self.assertEqual(sprint.em_note, '')
