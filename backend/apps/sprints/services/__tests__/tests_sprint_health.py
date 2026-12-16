"""Whether a running sprint is on track, from progress, time and the kickoff."""

from __future__ import annotations

from datetime import date

from django.test import TestCase

from apps.ai.models import Call, CallKind, CallStatus, CallType

from apps.sprints.models import SprintStatus, Task, TaskStatus
from apps.sprints.utils.enums import KickoffState, SprintHealth
from apps.sprints.services.sprint_health import KickoffReading, SprintHealthService
from apps.sprints.services.__tests__._factories import seed_project, seed_sprint, seed_user

#: A ten-day sprint, so day N is N/10 of the way through.
START, END = date(2026, 9, 1), date(2026, 9, 10)
AT_10, AT_50, AT_70 = date(2026, 9, 1), date(2026, 9, 5), date(2026, 9, 7)


class SprintHealthTests(TestCase):
    def setUp(self) -> None:
        self.owner = seed_user()
        self.project = seed_project(self.owner)
        self.sprint = seed_sprint(self.project, status=SprintStatus.ACTIVE, start=START, end=END)
        self.health = SprintHealthService()

    def _tasks(self, **counts: int) -> None:
        n = 0
        for status, count in counts.items():
            for _ in range(count):
                n += 1
                Task.objects.create(sprint=self.sprint, code=f'T-{n:03d}', title=f'Task {n}', status=status)

    def _kickoff(self, status: str) -> None:
        self.sprint.kickoff_call = Call.objects.create(
            user=self.owner, project=self.project, kind=CallKind.GROUP,
            type=CallType.SCHEDULED, ceremony_kind='sprint_kickoff', status=status,
        )
        self.sprint.save(update_fields=['kickoff_call'])

    def _at(self, today: date) -> str | None:
        return self.health.compute(self.sprint, today=today)

    # ── untouched board ──────────────────────────────────────────────

    def test_should_be_on_track_on_the_first_day_with_nothing_moved(self) -> None:
        self._tasks(todo=4)

        self.assertEqual(self._at(AT_10), SprintHealth.ON_TRACK)

    def test_should_read_not_started_halfway_with_nothing_moved(self) -> None:
        self._tasks(todo=4)

        self.assertEqual(self._at(AT_50), SprintHealth.NOT_STARTED)

    def test_should_read_not_started_rather_than_on_track_for_the_repro_sprint(self) -> None:
        # Day 10 of 15, nothing moved, kickoff missed: never on track.
        self.sprint.start_date, self.sprint.end_date = date(2026, 9, 21), date(2026, 10, 5)
        self._tasks(todo=4)
        self._kickoff(CallStatus.MISSED)

        self.assertEqual(self._at(date(2026, 9, 30)), SprintHealth.NOT_STARTED)

    # ── progress against the clock ───────────────────────────────────

    def test_should_be_on_track_halfway_with_half_done(self) -> None:
        self._tasks(done=2, todo=2)

        self.assertEqual(self._at(AT_50), SprintHealth.ON_TRACK)

    def test_should_be_at_risk_halfway_with_little_moving(self) -> None:
        self._tasks(in_progress=1, todo=5)

        self.assertEqual(self._at(AT_50), SprintHealth.AT_RISK)

    def test_should_be_off_track_at_seventy_percent_with_under_a_quarter_done(self) -> None:
        self._tasks(done=1, in_progress=3, todo=1)

        self.assertEqual(self._at(AT_70), SprintHealth.OFF_TRACK)

    def test_should_be_on_track_at_seventy_percent_with_most_done(self) -> None:
        self._tasks(done=3, in_progress=1)

        self.assertEqual(self._at(AT_70), SprintHealth.ON_TRACK)

    def test_should_leave_cancelled_and_draft_tasks_out_of_the_count(self) -> None:
        self._tasks(done=2, todo=2, cancelled=4, draft=4)

        self.assertEqual(self._at(AT_50), SprintHealth.ON_TRACK)

    # ── the kickoff ──────────────────────────────────────────────────

    def test_should_be_at_risk_when_the_kickoff_was_missed_even_on_pace(self) -> None:
        self._tasks(done=2, todo=2)
        self._kickoff(CallStatus.MISSED)

        self.assertEqual(self._at(AT_50), SprintHealth.AT_RISK)

    def test_should_be_at_risk_on_the_first_day_when_the_kickoff_was_missed(self) -> None:
        self._tasks(todo=4)
        self._kickoff(CallStatus.MISSED)

        self.assertEqual(self._at(AT_10), SprintHealth.AT_RISK)

    def test_should_be_on_track_once_a_missed_kickoff_is_rescheduled(self) -> None:
        self._tasks(done=2, todo=2)
        self._kickoff(CallStatus.SCHEDULED)

        self.assertEqual(self._at(AT_50), SprintHealth.ON_TRACK)

    def test_should_have_no_health_for_a_sprint_that_is_not_running(self) -> None:
        self.sprint.status = SprintStatus.PLANNED

        self.assertIsNone(self._at(AT_50))


class KickoffReadingTests(TestCase):
    def test_should_read_each_call_state(self) -> None:
        owner = seed_user()
        project = seed_project(owner)
        sprint = seed_sprint(project)
        self.assertEqual(KickoffReading.of(sprint), KickoffState.NONE)
        for status, state in [
            (CallStatus.SCHEDULED, KickoffState.SCHEDULED),
            (CallStatus.COMPLETED, KickoffState.HELD),
            (CallStatus.MISSED, KickoffState.MISSED),
        ]:
            sprint.kickoff_call = Call.objects.create(
                user=owner, project=project, kind=CallKind.GROUP, type=CallType.SCHEDULED,
                ceremony_kind='sprint_kickoff', status=status,
            )
            self.assertEqual(KickoffReading.of(sprint), state)
