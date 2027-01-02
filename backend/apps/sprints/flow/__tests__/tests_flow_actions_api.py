"""The Flow actions over HTTP, and a full stage answered 409 wherever a ticket is moved."""

from __future__ import annotations

from rest_framework.test import APIClient

from apps.sprints.models import FlowSettings, Task, TaskStatus
from apps.sprints.flow.__tests__._flow_case import FlowCase
from apps.sprints.services import TaskService
from apps.sprints.services.__tests__._factories import seed_user


class FlowActionsApiTests(FlowCase):
    def setUp(self) -> None:
        super().setUp()
        self.owner, self.dev = self.people(2)
        self.client = APIClient()
        self.client.force_authenticate(self.owner)

    def test_should_answer_409_with_the_tickets_to_finish_when_a_move_meets_a_full_stage(self) -> None:
        FlowSettings.objects.update_or_create(project=self.project, defaults={'plan_limit': 2})
        full = self.fill(TaskStatus.PLAN, 2)
        ticket = self.ticket(TaskStatus.BACKLOG)

        response = self.client.post(f'/api/tasks/{ticket.pk}/transition/', {'status': TaskStatus.PLAN}, format='json')

        self.assertEqual(response.status_code, 409)
        self.assertEqual((response.data['code'], response.data['count'], response.data['limit']), ('stage_full', 2, 2))
        self.assertEqual(sorted(response.data['tickets']), sorted(t.code for t in full))

    def test_should_answer_409_when_a_ticket_handed_to_a_chat_meets_a_full_build(self) -> None:
        self.fill(TaskStatus.BUILD, 4)
        ticket = self.ticket(TaskStatus.SPECS)

        response = self.client.post(
            '/api/project-sessions/task/',
            {'project': str(self.project.pk), 'kind': 'code', 'task': str(ticket.pk)},
            format='json',
        )

        self.assertEqual((response.status_code, response.data['code']), (409, 'stage_full'))

    def test_should_block_and_clear_a_ticket(self) -> None:
        ticket = self.ticket(TaskStatus.BUILD)
        url = f'/api/flow/tickets/{ticket.pk}/block/'

        self.assertEqual(self.client.post(url, {'reason': 'Waiting on design'}, format='json').status_code, 204)
        ticket.refresh_from_db()
        self.assertEqual(ticket.blocked_reason, 'Waiting on design')

        self.assertEqual(self.client.delete(url).status_code, 204)
        ticket.refresh_from_db()
        self.assertEqual(ticket.blocked_reason, '')

    def test_should_answer_400_to_a_block_without_a_reason(self) -> None:
        response = self.client.post(f'/api/flow/tickets/{self.ticket().pk}/block/', {}, format='json')

        self.assertEqual(response.status_code, 400)

    def test_should_answer_404_for_a_ticket_off_the_persons_projects(self) -> None:
        self.client.force_authenticate(seed_user('stranger@example.com'))

        self.assertEqual(self.client.delete(f'/api/flow/tickets/{self.ticket().pk}/block/').status_code, 404)

    def test_should_answer_403_to_a_member_marking_a_ticket_urgent(self) -> None:
        self.client.force_authenticate(self.dev)

        self.assertEqual(self.client.post(f'/api/flow/tickets/{self.ticket().pk}/urgent/').status_code, 403)

    def test_should_mark_a_ticket_urgent(self) -> None:
        ticket = self.ticket(TaskStatus.BUILD)

        self.assertEqual(self.client.post(f'/api/flow/tickets/{ticket.pk}/urgent/').status_code, 204)
        ticket.refresh_from_db()
        self.assertTrue(ticket.expedite)

    def test_should_read_and_change_the_settings(self) -> None:
        url = f'/api/flow/{self.project.pk}/settings/'
        self.assertEqual(self.client.get(url).data['build_limit'], None)

        response = self.client.patch(url, {'build_limit': 3}, format='json')

        self.assertEqual((response.status_code, response.data['build_limit']), (200, 3))

    def test_should_refuse_a_limit_below_one(self) -> None:
        response = self.client.patch(f'/api/flow/{self.project.pk}/settings/', {'test_limit': 0}, format='json')

        self.assertEqual(response.status_code, 400)

    def test_should_refuse_a_limit_above_the_most_and_keep_the_settings(self) -> None:
        url = f'/api/flow/{self.project.pk}/settings/'
        self.client.patch(url, {'test_limit': 5}, format='json')

        response = self.client.patch(url, {'test_limit': 32768}, format='json')

        self.assertEqual(response.status_code, 400)
        self.assertEqual(self.client.get(url).data['test_limit'], 5)

    def test_should_let_a_restored_ticket_back_after_another_was_made_urgent(self) -> None:
        first, second = self.ticket(TaskStatus.BUILD), self.ticket(TaskStatus.BUILD)
        self.client.post(f'/api/flow/tickets/{first.pk}/urgent/')
        TaskService().cancel_task(actor=self.actor, task=first)
        self.assertEqual(self.client.post(f'/api/flow/tickets/{second.pk}/urgent/').status_code, 204)

        response = self.client.post(f'/api/tasks/{first.pk}/restore/')

        self.assertEqual(response.status_code, 200)
        first.refresh_from_db()
        self.assertEqual((first.status, first.expedite), (TaskStatus.BACKLOG, False))
        self.assertEqual(Task.objects.filter(sprint=self.board, expedite=True).count(), 1)

    def test_should_reopen_a_finished_ticket_after_another_was_made_urgent(self) -> None:
        first, second = self.ticket(TaskStatus.DEPLOY), self.ticket(TaskStatus.BUILD)
        self.client.post(f'/api/flow/tickets/{first.pk}/urgent/')
        TaskService().set_task_status(actor=self.actor, task=first, status=TaskStatus.DONE, force=True)
        self.assertEqual(self.client.post(f'/api/flow/tickets/{second.pk}/urgent/').status_code, 204)

        response = self.client.post(f'/api/tasks/{first.pk}/reopen/')

        self.assertEqual(response.status_code, 200)
        first.refresh_from_db()
        self.assertEqual((first.status, first.expedite), (TaskStatus.DEPLOY, False))
        self.assertEqual(Task.objects.filter(sprint=self.board, expedite=True).count(), 1)
