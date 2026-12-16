"""The sprint plan over HTTP, and drafts kept out of everything else."""

from __future__ import annotations

from unittest import mock

from rest_framework.response import Response
from rest_framework.test import APITestCase

from apps.organizations.services.project_sprint_service import ProjectSprintService
from apps.projects.models import ProjectMembership
from apps.users.models import CustomUser

from apps.sprints.models import Sprint, SprintStatus
from apps.sprints.services.__tests__._factories import seed_project, seed_sprint, seed_user
from apps.sprints.services.live import SprintLive


class _Case(APITestCase):
    def setUp(self) -> None:
        self.owner = seed_user()
        self.project = seed_project(self.owner)
        self.client.force_authenticate(user=self.owner)

    def _open(self) -> dict:
        return self.client.post(f'/api/projects/{self.project.pk}/sprint-studio/').data

    def _url(self, draft: dict, rest: str = '') -> str:
        return f"/api/sprint-studio/{draft['id']}/{rest}"

    def _save(self, draft: dict, tasks: list[dict], **fields) -> Response:
        plan = {
            'name': 'Sign-in', 'goal': 'People can sign in', 'brief': '',
            'start_date': '2026-11-02', 'end_date': '2026-11-16', 'tasks': tasks, **fields,
        }
        return self.client.put(self._url(draft), plan, format='json')


class StudioApiTests(_Case):
    def test_should_open_a_draft_and_answer_with_its_snapshot(self) -> None:
        response = self.client.post(f'/api/projects/{self.project.pk}/sprint-studio/')

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data['status'], SprintStatus.DRAFT)
        self.assertEqual(response.data['tasks'], [])
        self.assertEqual(response.data['project_id'], str(self.project.pk))

    def test_should_list_the_projects_drafts(self) -> None:
        draft = self._open()

        response = self.client.get(f'/api/projects/{self.project.pk}/sprint-studio/')

        self.assertEqual([d['id'] for d in response.data['results']], [draft['id']])
        self.assertEqual(
            set(response.data['results'][0]), {'id', 'number', 'name', 'goal', 'status', 'task_count', 'updated_at'},
        )

    def test_should_save_and_commit_a_sprint(self) -> None:
        draft = self._open()
        saved = self._save(draft, [
            {'key': 'a', 'title': 'Form', 'description': 'Email and password'},
            {'key': 'b', 'title': 'Session', 'priority': 'high', 'depends_on': ['a']},
        ])
        form, session = saved.data['tasks']
        self.assertEqual((form['title'], session['priority'], session['depends_on']), ('Form', 'high', [form['id']]))
        self.assertEqual((form['assignee_user'], form['domain']), (None, 'generic'))

        response = self.client.post(self._url(draft, 'commit/'))

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['status'], SprintStatus.PLANNED)

    def test_should_say_why_it_refused_a_save(self) -> None:
        response = self._save(self._open(), [{'key': 'a', 'title': 'Form', 'depends_on': ['a']}])

        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.data['detail'], 'A task cannot wait on itself.')

    def test_should_say_why_it_refused_a_commit(self) -> None:
        draft = self._open()

        response = self.client.post(self._url(draft, 'commit/'))

        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.data['detail'], 'Give the sprint a goal before committing it.')

    def test_should_refuse_a_commit_from_a_member_who_cannot_manage(self) -> None:
        draft = self._open()
        member = CustomUser.objects.create_user(email='kofi@example.com', password='x', first_name='Kofi')
        ProjectMembership.objects.create(project=self.project, user=member)
        self.client.force_authenticate(user=member)

        self.assertEqual(self.client.get(self._url(draft)).status_code, 200)
        self.assertEqual(self.client.post(self._url(draft, 'commit/')).status_code, 403)

    def test_should_hide_a_draft_from_somebody_outside_the_project(self) -> None:
        draft = self._open()
        self.client.force_authenticate(user=CustomUser.objects.create_user(email='zed@example.com', password='x'))

        self.assertEqual(self.client.get(self._url(draft)).status_code, 404)

    def test_should_discard_a_draft(self) -> None:
        draft = self._open()

        self.assertEqual(self.client.delete(self._url(draft)).status_code, 204)
        self.assertEqual(self.client.get(self._url(draft)).status_code, 404)


class DraftVisibilityTests(_Case):
    def setUp(self) -> None:
        super().setUp()
        self.planned = seed_sprint(self.project, number=1, status=SprintStatus.PLANNED)
        self.draft = self._open()

    def test_should_leave_drafts_out_of_the_sprint_list(self) -> None:
        listed = self.client.get('/api/sprints/', {'project_id': self.project.pk}).data['results']
        asked = self.client.get('/api/sprints/', {'project_id': self.project.pk, 'status': 'draft'}).data['results']

        self.assertEqual(([s['id'] for s in listed], asked), ([str(self.planned.pk)], []))

    def test_should_leave_drafts_out_of_committed(self) -> None:
        self.assertEqual(list(Sprint.objects.filter(project=self.project).committed()), [self.planned])

    def test_should_leave_drafts_out_of_the_organisations_view(self) -> None:
        service = ProjectSprintService()

        self.assertEqual(list(service.listed(project_id=self.project.pk)), [self.planned])
        self.assertEqual(service.sprints_for(project_id=self.project.pk)['total'], 1)

    def test_should_send_nothing_to_the_boards_for_a_draft(self) -> None:
        event = self.project.sprints.get(pk=self.draft['id']).events.first()

        with mock.patch('apps.realtime_v2.RealtimeBus.sprint.publish') as publish:
            SprintLive().recorded(event.pk)

        publish.assert_not_called()
