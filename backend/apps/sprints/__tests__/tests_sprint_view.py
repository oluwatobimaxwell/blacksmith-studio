"""End-to-end tests for `SprintViewSet`.

The HTTP surface is read-only — sprint mutations go through agent
tools (`apps.teammates.agents.__shared__.sprint_tools.*`). This file covers
the read paths + asserts that the mutation surface is no longer
exposed.
"""

from __future__ import annotations

from datetime import date

from rest_framework.test import APIClient, APITestCase

from apps.projects.models import (
    Archetype,
    Project,
    SetupPath,
    Specialization,
)
from apps.sprints.models import Sprint, SprintStatus
from apps.users.models import CustomUser


def _seed_user_and_project():
    user = CustomUser.objects.create_user(
        email='owner@example.com',
        password='x',
        first_name='Owner',
    )
    project = Project.objects.create(
        user=user,
        name='Lendkit',
        archetype=Archetype.STARTUP_SENIOR,
        specialization=Specialization.FULLSTACK,
        setup_path=SetupPath.NEW,
    )
    return user, project


class SprintListTests(APITestCase):
    def setUp(self) -> None:
        self.user, self.project = _seed_user_and_project()
        self.client: APIClient
        self.client.force_authenticate(user=self.user)

    def test_should_require_authentication(self) -> None:
        self.client.force_authenticate(user=None)
        r = self.client.get('/api/sprints/')
        self.assertEqual(r.status_code, 401)

    def test_should_filter_by_status(self) -> None:
        Sprint.objects.create(
            project=self.project,
            number=1,
            name='P',
            status=SprintStatus.PLANNED,
            start_date=date(2026, 6, 1),
            end_date=date(2026, 6, 15),
        )
        Sprint.objects.create(
            project=self.project,
            number=2,
            name='A',
            status=SprintStatus.ACTIVE,
            start_date=date(2026, 5, 1),
            end_date=date(2026, 5, 15),
        )
        r = self.client.get('/api/sprints/?status=active')
        self.assertEqual(r.status_code, 200)
        names = [s['name'] for s in r.data['results']]
        self.assertEqual(names, ['A'])

    def test_should_put_the_next_sprint_first_when_they_are_planned(
        self,
    ) -> None:
        # A road map puts every sprint down at once, so the list of
        # planned ones spans months. It answers "what is next", and
        # newest-first opens on the sprint furthest away.
        for number, month in ((1, 9), (2, 10), (3, 11)):
            Sprint.objects.create(
                project=self.project,
                number=number,
                name=f'S{number}',
                status=SprintStatus.PLANNED,
                start_date=date(2026, month, 1),
                end_date=date(2026, month, 15),
            )

        r = self.client.get('/api/sprints/?status=planned')

        names = [s['name'] for s in r.data['results']]
        self.assertEqual(names, ['S1', 'S2', 'S3'])

    def test_should_put_the_latest_sprint_first_for_finished_work(
        self,
    ) -> None:
        # The other direction, and the reason this is not a global
        # flip: a list of finished sprints answers "what just
        # happened".
        for number, month in ((1, 3), (2, 4), (3, 5)):
            Sprint.objects.create(
                project=self.project,
                number=number,
                name=f'S{number}',
                status=SprintStatus.COMPLETED,
                start_date=date(2026, month, 1),
                end_date=date(2026, month, 15),
            )

        r = self.client.get('/api/sprints/?status=completed')

        names = [s['name'] for s in r.data['results']]
        self.assertEqual(names, ['S3', 'S2', 'S1'])

    def test_should_only_see_own_projects(self) -> None:
        Sprint.objects.create(
            project=self.project,
            number=1,
            name='Mine',
            status=SprintStatus.PLANNED,
            start_date=date(2026, 6, 1),
            end_date=date(2026, 6, 15),
        )
        other = CustomUser.objects.create_user(
            email='other@example.com',
            password='x',
            first_name='O',
        )
        other_project = Project.objects.create(
            user=other,
            name='X',
            archetype=Archetype.STARTUP_SENIOR,
            specialization=Specialization.FULLSTACK,
            setup_path=SetupPath.NEW,
        )
        Sprint.objects.create(
            project=other_project,
            number=1,
            name='Theirs',
            status=SprintStatus.PLANNED,
            start_date=date(2026, 6, 1),
            end_date=date(2026, 6, 15),
        )
        r = self.client.get('/api/sprints/')
        names = [s['name'] for s in r.data['results']]
        self.assertEqual(names, ['Mine'])


class SprintMutationsLockedDownTests(APITestCase):
    """Sprint lifecycle is agent-only. Verify the HTTP routes are gone."""

    def setUp(self) -> None:
        self.user, self.project = _seed_user_and_project()
        self.client.force_authenticate(user=self.user)
        self.sprint = Sprint.objects.create(
            project=self.project,
            number=1,
            name='A',
            status=SprintStatus.ACTIVE,
            start_date=date(2026, 5, 1),
            end_date=date(2026, 5, 15),
        )

    def _gone(self, status_code: int) -> None:
        # ReadOnlyModelViewSet returns 405 for unsupported methods on
        # known routes; custom @action paths that no longer exist 404.
        self.assertIn(status_code, (404, 405))

    def test_create_should_be_unavailable(self) -> None:
        r = self.client.post(
            '/api/sprints/',
            {
                'project_id': str(self.project.id),
                'name': 'X',
                'start_date': '2026-06-01',
                'end_date': '2026-06-15',
            },
            format='json',
        )
        self._gone(r.status_code)

    def test_partial_update_should_be_unavailable(self) -> None:
        r = self.client.patch(f'/api/sprints/{self.sprint.id}/', {'name': 'Y'}, format='json')
        self._gone(r.status_code)

    # DELETE is intentionally available (apprentice-driven hard delete).
    # State gating + behaviour are covered by `SprintDestroyTests`.

    def test_start_action_should_be_gone(self) -> None:
        r = self.client.post(f'/api/sprints/{self.sprint.id}/start/')
        self._gone(r.status_code)

    def test_complete_action_should_be_gone(self) -> None:
        r = self.client.post(f'/api/sprints/{self.sprint.id}/complete/')
        self._gone(r.status_code)

    # ARCHIVE is intentionally available (apprentice-driven, any
    # status → archived). Covered by `SprintArchiveTests`.

    def test_create_task_action_should_be_gone(self) -> None:
        r = self.client.post(
            f'/api/sprints/{self.sprint.id}/tasks/',
            {'title': 'X'},
            format='json',
        )
        self._gone(r.status_code)


class SprintStartWhenReadyTests(APITestCase):
    """Apprentice-driven start. Flips `planned → active`."""

    def setUp(self) -> None:
        self.user, self.project = _seed_user_and_project()
        self.client.force_authenticate(user=self.user)
        self.sprint = Sprint.objects.create(
            project=self.project,
            number=1,
            name='A',
            status=SprintStatus.PLANNED,
            start_date=date(2026, 5, 1),
            end_date=date(2026, 5, 15),
        )

    def test_should_flip_planned_to_active(self) -> None:
        r = self.client.post(
            f'/api/sprints/{self.sprint.id}/start-when-ready/',
        )
        self.assertEqual(r.status_code, 200, r.content)
        self.assertEqual(r.data['status'], SprintStatus.ACTIVE)
        self.assertIsNotNone(r.data['started_at'])

    def test_should_400_when_sprint_not_planned(self) -> None:
        self.sprint.status = SprintStatus.ACTIVE
        self.sprint.save(update_fields=['status'])
        r = self.client.post(
            f'/api/sprints/{self.sprint.id}/start-when-ready/',
        )
        self.assertEqual(r.status_code, 400)

    def test_should_start_alongside_a_sprint_already_active(
        self,
    ) -> None:
        Sprint.objects.create(
            project=self.project,
            number=2,
            name='Already running',
            code='OTHER',
            status=SprintStatus.ACTIVE,
            start_date=date(2026, 5, 16),
            end_date=date(2026, 5, 30),
        )
        r = self.client.post(
            f'/api/sprints/{self.sprint.id}/start-when-ready/',
        )
        self.assertEqual(r.status_code, 200)
        self.sprint.refresh_from_db()
        self.assertEqual(self.sprint.status, SprintStatus.ACTIVE)

    def test_should_404_when_sprint_belongs_to_someone_else(self) -> None:
        from apps.users.models import CustomUser

        other = CustomUser.objects.create_user(
            email='other-start@example.com',
            password='hunter22',
        )
        self.client.force_authenticate(user=other)
        r = self.client.post(
            f'/api/sprints/{self.sprint.id}/start-when-ready/',
        )
        self.assertEqual(r.status_code, 404)


class SprintCompleteWhenReadyTests(APITestCase):
    """Apprentice-driven completion gated on every task being done."""

    def setUp(self) -> None:
        self.user, self.project = _seed_user_and_project()
        self.client.force_authenticate(user=self.user)
        self.sprint = Sprint.objects.create(
            project=self.project,
            number=1,
            name='A',
            status=SprintStatus.ACTIVE,
            start_date=date(2026, 5, 1),
            end_date=date(2026, 5, 15),
        )

    def test_should_complete_when_all_tasks_done(self) -> None:
        from apps.sprints.models import Task, TaskStatus

        Task.objects.create(
            sprint=self.sprint,
            title='A',
            status=TaskStatus.DONE,
        )
        Task.objects.create(
            sprint=self.sprint,
            title='B',
            status=TaskStatus.DONE,
        )

        r = self.client.post(
            f'/api/sprints/{self.sprint.id}/complete-when-ready/',
        )

        self.assertEqual(r.status_code, 200, r.content)
        self.assertEqual(r.data['status'], SprintStatus.COMPLETED)
        self.assertIsNotNone(r.data['completed_at'])

    def test_should_complete_when_sprint_has_no_tasks(self) -> None:
        # Edge case: zero-task sprint. "All open tasks are done" is
        # vacuously true; allow the apprentice to close it.
        r = self.client.post(
            f'/api/sprints/{self.sprint.id}/complete-when-ready/',
        )
        self.assertEqual(r.status_code, 200, r.content)
        self.assertEqual(r.data['status'], SprintStatus.COMPLETED)

    def test_should_400_when_tasks_still_open(self) -> None:
        from apps.sprints.models import Task, TaskStatus

        Task.objects.create(
            sprint=self.sprint,
            title='A',
            status=TaskStatus.DONE,
        )
        Task.objects.create(
            sprint=self.sprint,
            title='B',
            status=TaskStatus.IN_PROGRESS,
        )

        r = self.client.post(
            f'/api/sprints/{self.sprint.id}/complete-when-ready/',
        )

        self.assertEqual(r.status_code, 400)
        self.sprint.refresh_from_db()
        self.assertEqual(self.sprint.status, SprintStatus.ACTIVE)

    def test_should_400_when_sprint_not_active(self) -> None:
        self.sprint.status = SprintStatus.PLANNED
        self.sprint.save(update_fields=['status'])
        r = self.client.post(
            f'/api/sprints/{self.sprint.id}/complete-when-ready/',
        )
        self.assertEqual(r.status_code, 400)


class SprintArchiveTests(APITestCase):
    """Apprentice-driven archive via `POST /api/sprints/<id>/archive/`.
    Accepts the sprint from any status (planned / active / completed /
    archived) — the only sprint-state action that doesn't gate on a
    specific starting status."""

    def setUp(self) -> None:
        self.user, self.project = _seed_user_and_project()
        self.client.force_authenticate(user=self.user)

    def _seed_sprint(self, status: str) -> Sprint:
        return Sprint.objects.create(
            project=self.project,
            number=1,
            name='A',
            status=status,
            start_date=date(2026, 5, 1),
            end_date=date(2026, 5, 15),
        )

    def _archive(self, sprint_id):
        return self.client.post(f'/api/sprints/{sprint_id}/archive/')

    def test_should_archive_planned_sprint(self) -> None:
        sprint = self._seed_sprint(status=SprintStatus.PLANNED)
        r = self._archive(sprint.id)
        self.assertEqual(r.status_code, 200, r.content)
        self.assertEqual(r.data['status'], SprintStatus.ARCHIVED)
        self.assertIsNotNone(r.data['archived_at'])

    def test_should_archive_active_sprint(self) -> None:
        sprint = self._seed_sprint(status=SprintStatus.ACTIVE)
        r = self._archive(sprint.id)
        self.assertEqual(r.status_code, 200, r.content)
        self.assertEqual(r.data['status'], SprintStatus.ARCHIVED)

    def test_should_archive_completed_sprint(self) -> None:
        sprint = self._seed_sprint(status=SprintStatus.COMPLETED)
        r = self._archive(sprint.id)
        self.assertEqual(r.status_code, 200, r.content)
        self.assertEqual(r.data['status'], SprintStatus.ARCHIVED)

    def test_should_be_idempotent_for_already_archived_sprint(self) -> None:
        sprint = self._seed_sprint(status=SprintStatus.ARCHIVED)
        r = self._archive(sprint.id)
        self.assertEqual(r.status_code, 200, r.content)
        self.assertEqual(r.data['status'], SprintStatus.ARCHIVED)

    def test_should_404_when_sprint_belongs_to_another_user(self) -> None:
        from apps.users.models import CustomUser

        intruder = CustomUser.objects.create_user(
            email='other@example.com',
            password='x',
        )
        sprint = self._seed_sprint(status=SprintStatus.PLANNED)
        self.client.force_authenticate(user=intruder)
        r = self._archive(sprint.id)
        self.assertEqual(r.status_code, 404)


class SprintDestroyTests(APITestCase):
    """Apprentice-driven hard delete via `DELETE /api/sprints/<id>/`.
    204 on success, 400 on state conflict, 404 cross-tenant."""

    def setUp(self) -> None:
        self.user, self.project = _seed_user_and_project()
        self.client.force_authenticate(user=self.user)

    def _seed_sprint(self, status: str = SprintStatus.PLANNED) -> Sprint:
        return Sprint.objects.create(
            project=self.project,
            number=1,
            name='A',
            status=status,
            start_date=date(2026, 5, 1),
            end_date=date(2026, 5, 15),
        )

    def test_should_delete_planned_sprint(self) -> None:
        sprint = self._seed_sprint(status=SprintStatus.PLANNED)
        r = self.client.delete(f'/api/sprints/{sprint.id}/')
        self.assertEqual(r.status_code, 204, r.content)
        self.assertFalse(Sprint.objects.filter(id=sprint.id).exists())

    def test_should_delete_archived_sprint(self) -> None:
        sprint = self._seed_sprint(status=SprintStatus.ARCHIVED)
        r = self.client.delete(f'/api/sprints/{sprint.id}/')
        self.assertEqual(r.status_code, 204, r.content)
        self.assertFalse(Sprint.objects.filter(id=sprint.id).exists())

    def test_should_400_when_sprint_is_active(self) -> None:
        sprint = self._seed_sprint(status=SprintStatus.ACTIVE)
        r = self.client.delete(f'/api/sprints/{sprint.id}/')
        self.assertEqual(r.status_code, 400)
        self.assertTrue(Sprint.objects.filter(id=sprint.id).exists())

    def test_should_400_when_sprint_is_completed(self) -> None:
        sprint = self._seed_sprint(status=SprintStatus.COMPLETED)
        r = self.client.delete(f'/api/sprints/{sprint.id}/')
        self.assertEqual(r.status_code, 400)
        self.assertTrue(Sprint.objects.filter(id=sprint.id).exists())

    def test_should_404_when_sprint_belongs_to_another_user(self) -> None:
        from apps.users.models import CustomUser

        intruder = CustomUser.objects.create_user(
            email='other@example.com',
            password='x',
        )
        sprint = self._seed_sprint(status=SprintStatus.PLANNED)
        self.client.force_authenticate(user=intruder)
        r = self.client.delete(f'/api/sprints/{sprint.id}/')
        self.assertEqual(r.status_code, 404)
        self.assertTrue(Sprint.objects.filter(id=sprint.id).exists())


class SprintCountsTests(APITestCase):
    def setUp(self) -> None:
        self.user, self.project = _seed_user_and_project()
        self.client.force_authenticate(user=self.user)

    def test_task_counts_should_include_in_review_bucket(self) -> None:
        from apps.sprints.models import Task, TaskStatus

        sprint = Sprint.objects.create(
            project=self.project,
            number=1,
            name='A',
            status=SprintStatus.ACTIVE,
            start_date=date(2026, 5, 1),
            end_date=date(2026, 5, 15),
        )
        Task.objects.create(sprint=sprint, title='1', status=TaskStatus.TODO)
        Task.objects.create(sprint=sprint, title='2', status=TaskStatus.IN_PROGRESS)
        Task.objects.create(sprint=sprint, title='3', status=TaskStatus.IN_REVIEW)
        Task.objects.create(sprint=sprint, title='4', status=TaskStatus.IN_REVIEW)
        Task.objects.create(sprint=sprint, title='5', status=TaskStatus.DONE)

        r = self.client.get(f'/api/sprints/{sprint.id}/')
        self.assertEqual(r.status_code, 200)
        self.assertEqual(
            r.data['task_counts'],
            {
                'total': 5,
                'draft': 0,
                'todo': 1,
                'in_progress': 1,
                'in_review': 2,
                'walkthrough': 0,
                'qa': 0,
                'design_review': 0,
                'blocked': 0,
                'completed': 1,
                'cancelled': 0,
                'backlog': 0,
                'plan': 0,
                'specs': 0,
                'build': 0,
                'review': 0,
                'test': 0,
                'deploy': 0,
                'maintain': 0,
            },
        )

    def test_should_return_per_status_counts(self) -> None:
        Sprint.objects.create(
            project=self.project,
            number=1,
            name='A',
            status=SprintStatus.ACTIVE,
            start_date=date(2026, 5, 1),
            end_date=date(2026, 5, 15),
        )
        Sprint.objects.create(
            project=self.project,
            number=2,
            name='P',
            status=SprintStatus.PLANNED,
            start_date=date(2026, 6, 1),
            end_date=date(2026, 6, 15),
        )
        Sprint.objects.create(
            project=self.project,
            number=3,
            name='Done',
            status=SprintStatus.COMPLETED,
            start_date=date(2026, 4, 1),
            end_date=date(2026, 4, 15),
        )

        r = self.client.get(
            '/api/sprints/counts/',
            {'project_id': str(self.project.id)},
        )
        self.assertEqual(r.status_code, 200)
        self.assertEqual(
            r.data,
            {
                'planned': 1,
                'active': 1,
                'completed': 1,
                'archived': 0,
            },
        )

    def test_should_require_project_id(self) -> None:
        r = self.client.get('/api/sprints/counts/')
        self.assertEqual(r.status_code, 400)
