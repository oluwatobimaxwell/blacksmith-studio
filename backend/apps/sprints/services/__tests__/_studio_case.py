"""`StudioCase` — a project, its owner and a studio, for the sprint plan's service tests."""

from __future__ import annotations

from datetime import date
from unittest import mock

from django.test import TestCase

from apps.sprints.models import Sprint, TaskDependency
from apps.sprints.services.sprint_studio import PlannedTask, SprintPlan, SprintStudio
from apps.sprints.services.__tests__._factories import actor_for, seed_project, seed_user


class StudioCase(TestCase):
    def setUp(self) -> None:
        self.owner = seed_user()
        self.project = seed_project(self.owner)
        self.actor = actor_for(self.owner)
        self.studio = SprintStudio()
        # What a product does when a sprint is committed is its own to test.
        patcher = mock.patch('apps.sprints.signals.sprint_committed.send')
        patcher.start()
        self.addCleanup(patcher.stop)
        self.plan = SprintPlan(studio=self.studio)

    def draft(self) -> Sprint:
        return self.studio.open(actor=self.actor, project=self.project)

    def save(self, sprint: Sprint, *tasks: PlannedTask, actor=None, **fields) -> Sprint:
        plan = {
            'name': 'Sign-in', 'goal': 'People can sign in', 'brief': '',
            'start_date': date(2026, 11, 2), 'end_date': date(2026, 11, 16), **fields,
        }
        return self.plan.save(actor=actor or self.actor, sprint=sprint, tasks=list(tasks), **plan)

    def planned(self) -> Sprint:
        return self.save(self.draft(), PlannedTask(key='a', title='Sign-in form'))

    @staticmethod
    def titles(sprint: Sprint) -> list[str]:
        return list(sprint.ordered_tasks().values_list('title', flat=True))

    @staticmethod
    def links(sprint: Sprint) -> set[tuple[str, str]]:
        return set(TaskDependency.objects.filter(task__sprint=sprint).values_list('depends_on__title', 'task__title'))
