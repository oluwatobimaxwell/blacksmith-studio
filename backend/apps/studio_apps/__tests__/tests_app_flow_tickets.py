"""An app on a Flow project: it reads, lists and sets the sprint statuses it knows, and they mean the same each way."""

from __future__ import annotations

from unittest import mock

from django.test import override_settings
from django.utils import timezone

from apps.projects.models import DeliveryMode, ProjectMode
from apps.sprints.models import Task, TaskStatus
from apps.sprints.services.flow.sandbox_capacity import SandboxCapacity
from apps.sprints.services.tasks.project_backlog import ProjectBacklog
from apps.studio_apps.__tests__._app_api_test_case import AppApiTestCase


@override_settings(FLOW_ENABLED=True)
class AppFlowTicketTests(AppApiTestCase):
    def setUp(self) -> None:
        super().setUp()
        type(self.project).objects.filter(pk=self.project.pk).update(
            mode=ProjectMode.PROFESSIONAL,
            delivery_mode=DeliveryMode.FLOW,
        )
        self.project.refresh_from_db()
        self.board = ProjectBacklog().for_project(self.project)
        self.installation.granted = ['tickets:change']
        self.installation.save(update_fields=['granted'])
        patcher = mock.patch.object(SandboxCapacity, 'limit', return_value=None)
        patcher.start()
        self.addCleanup(patcher.stop)
        self.token = self._token()

    def ticket(self, status: str) -> Task:
        now = timezone.now()
        return Task.objects.create(
            sprint=self.board,
            code=f'T-{Task.objects.count() + 1:03d}',
            title=status,
            status=status,
            assignee_user=self.admin,
            intent_approved_at=now,
            spec_approved_at=now,
        )

    def status_of(self, ticket: Task) -> str:
        ticket.refresh_from_db()
        return ticket.status

    def patch(self, ticket: Task, status: str):
        return self._api('patch', f'tickets/{ticket.pk}/', self.token, {'status': status})

    def test_should_read_a_ticket_in_build_as_in_progress(self) -> None:
        ticket = self.ticket(TaskStatus.BUILD)

        self.assertEqual(self._api('get', f'tickets/{ticket.pk}/', self.token).data['status'], TaskStatus.IN_PROGRESS)

    def test_should_list_the_tickets_in_build_for_in_progress(self) -> None:
        building = self.ticket(TaskStatus.BUILD)
        self.ticket(TaskStatus.DESIGN)

        listed = self._api('get', 'tickets/?status=in_progress', self.token).data['results']

        self.assertEqual([each['id'] for each in listed], [str(building.pk)])

    def test_should_change_nothing_when_an_app_sets_the_status_a_ticket_already_reads_as(self) -> None:
        design, deploy = self.ticket(TaskStatus.DESIGN), self.ticket(TaskStatus.DEPLOY)

        answers = (
            self.patch(design, TaskStatus.TODO).status_code,
            self.patch(deploy, TaskStatus.IN_REVIEW).status_code,
        )

        self.assertEqual(answers, (200, 200))
        self.assertEqual((self.status_of(design), self.status_of(deploy)), (TaskStatus.DESIGN, TaskStatus.DEPLOY))

    def test_should_move_a_ticket_to_the_stage_the_status_names(self) -> None:
        design, building = self.ticket(TaskStatus.DESIGN), self.ticket(TaskStatus.BUILD)

        answers = (self.patch(design, TaskStatus.IN_PROGRESS), self.patch(building, TaskStatus.CANCELLED))

        self.assertEqual([each.status_code for each in answers], [200, 200], [each.data for each in answers])

        self.assertEqual((self.status_of(design), self.status_of(building)), (TaskStatus.BUILD, TaskStatus.CANCELLED))

    def test_should_refuse_to_send_a_flow_ticket_back_to_to_do(self) -> None:
        ticket = self.ticket(TaskStatus.BUILD)

        response = self.patch(ticket, TaskStatus.TODO)

        self.assertEqual(response.status_code, 400)
        self.assertEqual(self.status_of(ticket), TaskStatus.BUILD)
