"""Model-level method tests — `Sprint.task_stats` annotated + aggregate paths."""

from __future__ import annotations

from datetime import date

from django.test import TestCase

from apps.projects.models import (
    Archetype,
    Project,
    SetupPath,
    Specialization,
)
from apps.sprints.models import Sprint, SprintStatus, Task, TaskStatus
from apps.users.models import CustomUser

#: A sprint's tickets never sit in Flow's own statuses.
FLOW_STATUSES_EMPTY = {'backlog': 0, 'plan': 0, 'specs': 0, 'build': 0, 'review': 0, 'test': 0, 'deploy': 0, 'maintain': 0}


def _seed_sprint_with_mixed_tasks() -> Sprint:
    user = CustomUser.objects.create_user(
        email='owner@example.com',
        password='x',
        first_name='O',
    )
    project = Project.objects.create(
        user=user,
        name='P',
        archetype=Archetype.STARTUP_SENIOR,
        specialization=Specialization.FULLSTACK,
        setup_path=SetupPath.NEW,
    )
    sprint = Sprint.objects.create(
        project=project,
        number=1,
        code='STAT',
        name='S',
        status=SprintStatus.ACTIVE,
        start_date=date(2026, 5, 1),
        end_date=date(2026, 5, 15),
    )
    Task.objects.create(sprint=sprint, title='1', status=TaskStatus.TODO)
    Task.objects.create(sprint=sprint, title='2', status=TaskStatus.IN_PROGRESS)
    Task.objects.create(sprint=sprint, title='3', status=TaskStatus.IN_REVIEW)
    Task.objects.create(sprint=sprint, title='4', status=TaskStatus.IN_REVIEW)
    Task.objects.create(sprint=sprint, title='5', status=TaskStatus.BLOCKED)
    Task.objects.create(sprint=sprint, title='6', status=TaskStatus.DONE)
    return sprint


class SprintTaskStatsTests(TestCase):
    def test_should_compute_breakdown_with_aggregate_query(self) -> None:
        sprint = _seed_sprint_with_mixed_tasks()
        # Re-fetch the bare row (no annotations) so the aggregate path
        # gets exercised.
        fresh = Sprint.objects.get(pk=sprint.pk)
        self.assertEqual(
            fresh.task_stats(),
            {
                'total': 6,
                'draft': 0,
                'todo': 1,
                'in_progress': 1,
                'in_review': 2,
                'walkthrough': 0,
                'qa': 0,
                'design_review': 0,
                'blocked': 1,
                'completed': 1,
                'cancelled': 0,
                **FLOW_STATUSES_EMPTY,
            },
        )

    def test_should_prefer_annotated_counts_when_present(self) -> None:
        sprint = _seed_sprint_with_mixed_tasks()
        # Mimic what `SprintViewSet.get_queryset` produces: annotated
        # `_count_*` attrs. We pre-set obviously-bogus values so the
        # test fails loud if the method falls through to the aggregate.
        annotated = Sprint.objects.filter(pk=sprint.pk).with_task_stats().first()
        assert annotated is not None
        # Overwrite to a sentinel so we can detect the fallback path.
        annotated._count_total = 999  # type: ignore[attr-defined]
        self.assertEqual(annotated.task_stats()['total'], 999)

    def test_should_return_zeroes_for_empty_sprint(self) -> None:
        user = CustomUser.objects.create_user(
            email='empty@example.com',
            password='x',
            first_name='E',
        )
        project = Project.objects.create(
            user=user,
            name='P',
            archetype=Archetype.STARTUP_SENIOR,
            specialization=Specialization.FULLSTACK,
            setup_path=SetupPath.NEW,
        )
        sprint = Sprint.objects.create(
            project=project,
            number=1,
            code='EMP',
            name='S',
            status=SprintStatus.PLANNED,
            start_date=date(2026, 5, 1),
            end_date=date(2026, 5, 15),
        )
        self.assertEqual(
            sprint.task_stats(),
            {
                'total': 0,
                'draft': 0,
                'todo': 0,
                'in_progress': 0,
                'in_review': 0,
                'walkthrough': 0,
                'qa': 0,
                'design_review': 0,
                'blocked': 0,
                'completed': 0,
                'cancelled': 0,
                **FLOW_STATUSES_EMPTY,
            },
        )
