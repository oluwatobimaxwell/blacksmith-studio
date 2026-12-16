"""What the project's bar and drawer are drawn from.

`GET /api/tasks/projects/{project_id}/active-runs` — the boundary,
and the shape. The interesting part is that this is a query rather
than a registry: a run has had a row since somebody pressed the
button, so the only thing that can be wrong here is which rows it
picks and what it says about them.
"""

from __future__ import annotations

from datetime import date, timedelta

from django.utils import timezone
from rest_framework.test import APITestCase

from apps.projects.models import (
    Archetype, Project, SetupPath, Specialization,
)
from apps.users.models import CustomUser

from apps.sprints.models import Sprint, SprintStatus, Task, TaskRun, TaskRunState


def _url(project_id: str) -> str:
    return f'/api/tasks/projects/{project_id}/active-runs'


def _seed(email: str = 'owner@example.com'):
    user = CustomUser.objects.create_user(
        email=email, password='x', first_name='O',
    )
    project = Project.objects.create(
        user=user, name='P', archetype=Archetype.STARTUP_SENIOR,
        specialization=Specialization.FULLSTACK, setup_path=SetupPath.NEW,
    )
    sprint = Sprint.objects.create(
        project=project, number=1, code='TST', name='S',
        status=SprintStatus.ACTIVE,
        start_date=date(2026, 5, 1), end_date=date(2026, 5, 15),
    )
    return user, project, sprint


def _task(sprint: Sprint, code: str = 'TST-001') -> Task:
    return Task.objects.create(
        sprint=sprint, code=code, title=f'Ticket {code}',
    )


class ActiveRunsViewTests(APITestCase):
    def setUp(self) -> None:
        self.user, self.project, self.sprint = _seed()
        self.client.force_authenticate(self.user)

    def test_should_refuse_an_anonymous_reader(self) -> None:
        self.client.force_authenticate(None)

        r = self.client.get(_url(str(self.project.id)))

        self.assertEqual(r.status_code, 401)

    def test_should_hide_another_persons_project(self) -> None:
        other, project, _ = _seed(email='other@example.com')

        r = self.client.get(_url(str(project.id)))

        self.assertEqual(r.status_code, 404)

    def test_should_answer_nothing_when_nobody_is_working(self) -> None:
        r = self.client.get(_url(str(self.project.id)))

        self.assertEqual(r.status_code, 200)
        body = r.json()
        self.assertEqual((body['project_id'], body['runs']), (str(self.project.id), []))
        self.assertTrue(body['at'])

    def test_should_report_the_run_and_the_ticket_it_is_on(self) -> None:
        task = _task(self.sprint)
        started = timezone.now()
        run = TaskRun.objects.create(
            task=task, agent_slug='tunde',
            state=TaskRunState.RUNNING, started_at=started,
        )

        entry = self.client.get(_url(str(self.project.id))).json()['runs'][0]

        self.assertEqual(entry['run_id'], str(run.pk))
        self.assertEqual(entry['task_id'], str(task.pk))
        self.assertEqual(entry['sprint_id'], str(self.sprint.pk))
        self.assertEqual(entry['task_code'], 'TST-001')
        self.assertEqual(entry['task_title'], 'Ticket TST-001')
        self.assertEqual(entry['agent_slug'], 'tunde')
        self.assertEqual(entry['kind'], 'turn')
        self.assertEqual(entry['state'], 'running')
        self.assertAlmostEqual(entry['since'], started.timestamp(), places=3)

    def test_should_count_a_queued_run_from_when_it_was_asked_for(
        self,
    ) -> None:
        """`started_at` is unset until a worker picks it up, and a
        queued run with no clock reads as though nothing was
        happening."""
        run = TaskRun.objects.create(
            task=_task(self.sprint), agent_slug='ravi',
            state=TaskRunState.QUEUED,
        )

        entry = self.client.get(_url(str(self.project.id))).json()['runs'][0]

        self.assertEqual(entry['state'], 'queued')
        self.assertAlmostEqual(
            entry['since'], run.created_at.timestamp(), places=3,
        )

    def test_should_leave_out_runs_that_have_ended(self) -> None:
        for state in (
            TaskRunState.SUCCEEDED, TaskRunState.FAILED,
            TaskRunState.NO_CHANGE,
        ):
            TaskRun.objects.create(
                task=_task(self.sprint, code=f'TST-{state}'),
                agent_slug='tunde', state=state,
            )

        self.assertEqual(
            self.client.get(_url(str(self.project.id))).json()['runs'], [],
        )

    def test_should_leave_out_another_projects_runs(self) -> None:
        _, _, elsewhere = _seed(email='stranger@example.com')
        TaskRun.objects.create(
            task=_task(elsewhere), agent_slug='tunde',
            state=TaskRunState.RUNNING,
        )

        self.assertEqual(
            self.client.get(_url(str(self.project.id))).json()['runs'], [],
        )

    def test_should_lead_with_the_one_that_has_been_going_longest(
        self,
    ) -> None:
        """The bar names one of them, and that is the one a reader is
        most likely to be waiting on."""
        older = TaskRun.objects.create(
            task=_task(self.sprint, code='TST-001'), agent_slug='tunde',
            state=TaskRunState.RUNNING,
        )
        TaskRun.objects.create(
            task=_task(self.sprint, code='TST-002'), agent_slug='ravi',
            state=TaskRunState.RUNNING,
        )
        TaskRun.objects.filter(pk=older.pk).update(
            created_at=timezone.now() - timedelta(minutes=9),
        )

        codes = [
            entry['task_code']
            for entry in self.client.get(
                _url(str(self.project.id)),
            ).json()['runs']
        ]

        self.assertEqual(codes, ['TST-001', 'TST-002'])

    def test_should_say_where_the_work_is_happening(self) -> None:
        """A run reads `running` for the half minute its container is
        starting, and "starting up" is a different thing to be told
        than "writing your ticket"."""
        from apps.sandboxes.enums import SandboxState
        from apps.sandboxes.models import Sandbox

        task = _task(self.sprint)
        TaskRun.objects.create(
            task=task, agent_slug='tunde', state=TaskRunState.RUNNING,
        )
        Sandbox.objects.create(
            project=self.project, task=task, state=SandboxState.READY,
        )

        entry = self.client.get(_url(str(self.project.id))).json()['runs'][0]

        self.assertEqual(entry['sandbox_state'], 'ready')

    def test_should_say_nothing_about_a_container_that_is_gone(
        self,
    ) -> None:
        from apps.sandboxes.enums import SandboxState
        from apps.sandboxes.models import Sandbox

        task = _task(self.sprint)
        TaskRun.objects.create(
            task=task, agent_slug='tunde', state=TaskRunState.RUNNING,
        )
        Sandbox.objects.create(
            project=self.project, task=task, state=SandboxState.FINISHED,
        )

        entry = self.client.get(_url(str(self.project.id))).json()['runs'][0]

        self.assertEqual(entry['sandbox_state'], '')
