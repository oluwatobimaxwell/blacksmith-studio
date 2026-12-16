"""Tests for `SprintPlanningAssigner` — distributing drafted tasks to
the best-fit member by domain, with least-loaded tie-breaking."""

from __future__ import annotations

from datetime import date, timedelta

from django.test import TestCase

from apps.organizations.__tests__.factories import make_academy, make_user
from apps.projects.models import (
    Archetype,
    Project,
    ProjectMembership,
    SetupPath,
    Specialization,
)
from apps.sprints.models import Sprint, SprintStatus, Task, TaskStatus

from apps.ai.services.sprint_assignment import SprintPlanningAssigner


def _project(owner, org, spec=Specialization.FULLSTACK):
    return Project.objects.create(
        user=owner, organization=org, name='Atlas',
        archetype=Archetype.STARTUP_SENIOR, specialization=spec,
        setup_path=SetupPath.NEW,
    )


class SprintPlanningAssignerTests(TestCase):
    def setUp(self) -> None:
        self.owner = make_user('owner@ex.com', 'Owner')  # fullstack
        self.org = make_academy(owner=self.owner)
        self.project = _project(self.owner, self.org)
        self.fe = make_user('fe@ex.com', 'Fifi')
        self.be = make_user('be@ex.com', 'Ben')
        ProjectMembership.objects.create(
            project=self.project, user=self.fe,
            specialization=Specialization.FRONTEND,
        )
        ProjectMembership.objects.create(
            project=self.project, user=self.be,
            specialization=Specialization.BACKEND,
        )
        self.assigner = SprintPlanningAssigner()

    def _assign(self, domain, sprint=None):
        return self.assigner.default_assignee_for(
            project=self.project, domain=domain,
            acting_user=self.owner, sprint=sprint,
        )

    def test_should_send_a_frontend_task_to_the_frontend_member(self) -> None:
        self.assertEqual(self._assign('frontend'), self.fe.id)

    def test_should_send_a_backend_task_to_the_backend_member(self) -> None:
        self.assertEqual(self._assign('backend'), self.be.id)

    def test_should_leave_a_generic_task_unassigned(self) -> None:
        self.assertIsNone(self._assign('generic'))

    def test_should_fall_back_to_apprentice_on_a_solo_project(self) -> None:
        solo_owner = make_user('solo@ex.com', 'Solo')
        solo = _project(solo_owner, make_academy(
            owner=solo_owner, slug='solo-org', name='Solo Org',
            billing_email='b@solo.example',
        ))
        result = self.assigner.default_assignee_for(
            project=solo, domain='backend', acting_user=solo_owner,
        )
        self.assertEqual(result, solo_owner.id)

    def test_should_break_ties_toward_the_least_loaded_member(self) -> None:
        faye = make_user('fe2@ex.com', 'Faye')
        ProjectMembership.objects.create(
            project=self.project, user=faye,
            specialization=Specialization.FRONTEND,
        )
        today = date.today()
        sprint = Sprint.objects.create(
            project=self.project, number=1, code='ATL', name='S1',
            status=SprintStatus.ACTIVE,
            start_date=today, end_date=today + timedelta(days=14),
        )
        # Fifi already carries a task this sprint; Faye is free.
        Task.objects.create(
            sprint=sprint, title='Existing', code='ATL-1',
            status=TaskStatus.TODO, assignee_user=self.fe,
        )
        self.assertEqual(self._assign('frontend', sprint=sprint), faye.id)
