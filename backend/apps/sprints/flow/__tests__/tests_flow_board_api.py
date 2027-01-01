"""`GET /api/flow/{project_id}/`, and the board sent live."""

from __future__ import annotations

from unittest import mock

from rest_framework.test import APIClient

from apps.projects.models import DeliveryMode
from apps.sprints.flow.__tests__._flow_case import FlowCase
from apps.sprints.flow.services import FlowBoardLive
from apps.sprints.flow.services.flow_stages import FlowStages
from apps.sprints.models import BOARD_STATUSES, TaskStatus
from apps.sprints.services.__tests__._factories import seed_user


class FlowBoardApiTests(FlowCase):
    def setUp(self) -> None:
        super().setUp()
        self.people(1)
        self.client = APIClient()
        self.client.force_authenticate(self.owner)

    def url(self) -> str:
        return f'/api/flow/{self.project.pk}/'

    def test_should_show_a_member_the_board(self) -> None:
        self.fill(TaskStatus.BUILD, 2)

        response = self.client.get(self.url())

        self.assertEqual(response.status_code, 200)
        build = next(column for column in response.data['stages'] if column['stage'] == TaskStatus.BUILD)
        self.assertEqual((build['count'], build['limit']['limit'], build['full']), (2, 2, True))
        self.assertEqual(response.data['board_id'], str(self.board.pk))

    def test_should_answer_404_to_somebody_not_on_the_project(self) -> None:
        self.client.force_authenticate(seed_user('stranger@example.com'))

        self.assertEqual(self.client.get(self.url()).status_code, 404)

    def test_should_answer_404_for_a_sprint_project(self) -> None:
        self.project.delivery_mode = DeliveryMode.SPRINT
        self.project.save(update_fields=['delivery_mode'])

        self.assertEqual(self.client.get(self.url()).status_code, 404)

    def test_should_say_a_project_runs_on_flow(self) -> None:
        self.assertTrue(self.client.get(f'/api/projects/{self.project.pk}/').data['is_flow'])

        self.project.delivery_mode = DeliveryMode.SPRINT
        self.project.save(update_fields=['delivery_mode'])
        self.assertFalse(self.client.get(f'/api/projects/{self.project.pk}/').data['is_flow'])

    def test_should_show_a_tickets_block_and_urgency_on_the_task_list(self) -> None:
        self.ticket(TaskStatus.BUILD, blocked_reason='Waiting on the key', expedite=True)

        row = self.client.get('/api/tasks/', {'sprint_id': str(self.board.pk)}).data['results'][0]

        self.assertEqual((row['blocked_reason'], row['expedite']), ('Waiting on the key', True))

    def test_should_list_a_ticket_on_every_stage_of_the_board(self) -> None:
        for stage in FlowStages.FLOW_ONLY:
            self.ticket(stage)

        rows = self.client.get('/api/tasks/', {'sprint_id': str(self.board.pk), 'on_flow_board': 'true'}).data
        self.assertEqual(sorted(row['status'] for row in rows['results']), sorted(FlowStages.FLOW_ONLY))

    def test_should_keep_every_stage_on_the_board_list_sent_live(self) -> None:
        self.assertLessEqual(set(FlowStages.FLOW_ONLY), set(BOARD_STATUSES))

    def test_should_send_the_board_on_the_sprint_channel(self) -> None:
        with mock.patch('apps.realtime_v2.RealtimeBus.sprint') as sprint:
            FlowBoardLive().publish(self.project)

        (project_id, action), payload = sprint.publish.call_args
        self.assertEqual((project_id, action), (self.project.pk, 'flow_board'))
        self.assertEqual(payload['board']['board_id'], str(self.board.pk))

    def test_should_send_nothing_for_a_sprint_project(self) -> None:
        self.project.delivery_mode = DeliveryMode.SPRINT
        with mock.patch('apps.realtime_v2.RealtimeBus.sprint') as sprint:
            FlowBoardLive().publish(self.project)

        sprint.publish.assert_not_called()
