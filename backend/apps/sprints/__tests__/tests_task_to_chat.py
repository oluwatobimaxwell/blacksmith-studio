"""A ticket dropped on a person's chats: theirs to own when nobody does, a teammate picked for it, and worked in a new
chat of the kind it was dropped on with the ticket as its brief."""

from __future__ import annotations

from unittest import mock

from rest_framework.test import APITestCase

from apps.ai.__tests__._stand_in_team import StandInTeam
from apps.ai.agent_slugs import AgentSlug
from apps.previews.__tests__._factories import seed_starter_project, seed_user
from apps.projects.models import ProjectMembership, ProjectMode

from apps.sprints.models import ProjectSession, TaskMessage
from apps.sprints.utils.enums import ProjectSessionKind
from apps.sprints.__tests__.factories import make_sprint, make_task


class TaskToChatTests(StandInTeam, APITestCase):
    def setUp(self) -> None:
        self.project = seed_starter_project()
        self.project.mode = ProjectMode.PROFESSIONAL
        self.project.ai_teammates_enabled = True
        self.project.save(update_fields=['mode', 'ai_teammates_enabled'])
        self.user = self.project.user
        self.client.force_authenticate(self.user)
        self.sprint = make_sprint(self.project)

    def drop(self, task, kind: str = ProjectSessionKind.CODE, note: str = ''):
        with mock.patch('apps.sprints.services.runs.task_run_service.TaskRunService.dispatch'), \
                mock.patch('apps.sprints.services.tasks.task_service.TaskService.default_teammate_for', return_value=AgentSlug.RAVI):
            return self.client.post('/api/project-sessions/task/', {'project': str(self.project.pk), 'kind': kind, 'task': str(task.pk), 'note': note}, format='json')

    def test_should_own_an_unowned_ticket_pick_its_teammate_and_work_it_in_a_new_chat(self) -> None:
        task = make_task(self.sprint, title='Add the logout button')

        answer = self.drop(task, note='Keep it on the header.')

        task.refresh_from_db()
        session = ProjectSession.objects.get(pk=answer.json()['id'])
        self.assertEqual(answer.status_code, 201)
        self.assertEqual((task.assignee_user, task.assignee_agent_slug), (self.user, AgentSlug.RAVI))
        self.assertEqual((session.kind, session.agent_slug), (ProjectSessionKind.CODE, AgentSlug.RAVI))
        body = TaskMessage.objects.get(session=session).body
        self.assertTrue(body.startswith(f'Work on {task.code}: Add the logout button'))
        self.assertIn('Keep it on the header.', body)
        self.assertIn(f'Ticket {task.pk} on sprint {self.sprint.pk}', body)

    def test_should_leave_an_owned_ticket_with_its_owner_and_teammate(self) -> None:
        owner = seed_user('owner@example.com')
        task = make_task(self.sprint, assignee_user=owner, assignee_agent_slug=AgentSlug.TUNDE)

        answer = self.drop(task)

        task.refresh_from_db()
        self.assertEqual((task.assignee_user, task.assignee_agent_slug), (owner, AgentSlug.TUNDE))
        self.assertEqual(ProjectSession.objects.get(pk=answer.json()['id']).agent_slug, AgentSlug.TUNDE)

    def test_should_let_a_member_who_does_not_manage_the_project_work_a_ticket_in_their_own_chat(self) -> None:
        member = seed_user('ama@example.com')
        ProjectMembership.objects.create(project=self.project, user=member)
        owner = seed_user('owner@example.com')
        task = make_task(self.sprint, assignee_user=owner, assignee_agent_slug=AgentSlug.TUNDE)
        self.client.force_authenticate(member)

        answer = self.drop(task, kind=ProjectSessionKind.AGENT)

        self.assertEqual(answer.status_code, 201)
        session = ProjectSession.objects.get(pk=answer.json()['id'])
        task.refresh_from_db()
        self.assertEqual((session.user, task.assignee_user), (member, owner))

    def test_should_send_the_files_uploaded_for_the_ticket_with_it(self) -> None:
        task = make_task(self.sprint)
        upload = '7b9a1c3e-0f2d-4c6b-9e8a-1d2c3b4a5f60'
        with mock.patch('apps.sprints.services.chats.project_session_service.TicketUploads.take', return_value=[]) as taken, \
                mock.patch('apps.sprints.services.runs.task_run_service.TaskRunService.dispatch'), \
                mock.patch('apps.sprints.services.tasks.task_service.TaskService.default_teammate_for', return_value=AgentSlug.RAVI):
            answer = self.client.post('/api/project-sessions/task/', {
                'project': str(self.project.pk), 'kind': ProjectSessionKind.CODE, 'task': str(task.pk), 'upload_ids': [upload],
            }, format='json')

        self.assertEqual(answer.status_code, 201)
        self.assertEqual((taken.call_args.kwargs['owner_id'], taken.call_args.kwargs['upload_ids']), (str(task.pk), [upload]))

    def test_should_find_a_ticket_by_its_code_on_one_project(self) -> None:
        task = make_task(self.sprint)
        make_task(make_sprint(seed_starter_project(email='third@example.com')))

        found = self.client.get('/api/tasks/', {'project': str(self.project.pk), 'code': task.code}).json()['results']

        self.assertEqual([each['id'] for each in found], [str(task.pk)])

    def test_should_refuse_a_ticket_of_another_project(self) -> None:
        other = seed_starter_project(email='other@example.com')
        task = make_task(make_sprint(other))

        self.assertEqual(self.drop(task).status_code, 404)
