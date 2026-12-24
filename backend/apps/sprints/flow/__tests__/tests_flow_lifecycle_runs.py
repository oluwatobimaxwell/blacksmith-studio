"""A Flow ticket's lifecycle as records and live events: each action a move runs is a `FlowActionRun`, queued, started
and finished, and the project's tabs hear `flow_step` and `flow_action` as it happens. A page reads the runs from
`GET /flow/tickets/{id}/lifecycle/`."""

from __future__ import annotations

from unittest import mock

from django.db import transaction
from rest_framework.test import APIClient

from apps.sprints.flow.__tests__._flow_case import FlowCase
from apps.sprints.flow.lifecycle.actions.flow_action_record import FlowActionRecord
from apps.sprints.flow.lifecycle.stages.on_build.actions import HandBackFindings, StartTeammate
from apps.sprints.models import FlowActionRunStatus, FlowMoment, ProjectSession, TaskStatus
from apps.sprints.services.__tests__._factories import seed_user
from apps.sprints.services.tasks.task_service import TaskService
from apps.sprints.utils.enums import ProjectSessionKind

PUBLISH = 'apps.realtime_v2.RealtimeBus.sprint.publish'


class FlowLifecycleRunsTests(FlowCase):
    def move(self, task, status: str) -> None:
        with self.captureOnCommitCallbacks(execute=True):
            TaskService().set_task_status(actor=self.actor, task=task, status=status)

    def sent(self, publish, action: str) -> list[dict]:
        return [call.kwargs for call in publish.call_args_list if call.args[1:2] == (action,)]

    def test_should_record_each_action_a_move_runs(self) -> None:
        task = self.ticket(TaskStatus.SPECS)

        self.move(task, TaskStatus.BUILD)

        run = task.flow_action_runs.get()
        self.assertEqual((run.stage, run.moment, run.action), (TaskStatus.BUILD, FlowMoment.ENTERED, 'StartTeammate'))
        self.assertEqual((run.from_status, run.to_status), (TaskStatus.SPECS, TaskStatus.BUILD))
        self.assertEqual(run.status, FlowActionRunStatus.NOT_BUILT)
        self.assertIsNotNone(run.started_at)
        self.assertIsNotNone(run.finished_at)

    def test_should_record_a_failed_action_and_still_run_the_rest(self) -> None:
        task = self.ticket(TaskStatus.DEPLOY)

        with mock.patch.object(HandBackFindings, 'run', side_effect=RuntimeError('boom')):
            self.move(task, TaskStatus.BUILD)

        statuses = dict(task.flow_action_runs.values_list('action', 'status'))
        self.assertEqual(statuses['HandBackFindings'], FlowActionRunStatus.FAILED)
        self.assertEqual(statuses['StartTeammate'], FlowActionRunStatus.NOT_BUILT)

    def test_should_send_the_step_then_each_run_as_it_starts_and_finishes(self) -> None:
        task = self.ticket(TaskStatus.SPECS)

        with mock.patch(PUBLISH) as publish:
            self.move(task, TaskStatus.BUILD)

        (step,) = self.sent(publish, 'flow_step')
        self.assertEqual((step['task_id'], step['stage'], step['moment']), (str(task.pk), TaskStatus.BUILD, 'entered'))
        self.assertEqual([run['status'] for run in step['runs']], [FlowActionRunStatus.QUEUED])
        runs = [sent['run']['status'] for sent in self.sent(publish, 'flow_action')]
        self.assertEqual(runs, [FlowActionRunStatus.RUNNING, FlowActionRunStatus.NOT_BUILT])

    def test_should_link_an_agent_run_to_the_chat_it_started(self) -> None:
        task = self.ticket(TaskStatus.SPECS)
        chat = ProjectSession.objects.create(project=self.project, user=self.owner, kind=ProjectSessionKind.AGENT)

        with (
            mock.patch.object(StartTeammate, 'built', True),
            mock.patch.object(StartTeammate, 'run', return_value=chat),
        ):
            with mock.patch(PUBLISH) as publish:
                self.move(task, TaskStatus.BUILD)

        run = task.flow_action_runs.get()
        self.assertEqual((run.status, run.chat_id), (FlowActionRunStatus.DONE, chat.pk))
        self.assertEqual(self.sent(publish, 'flow_action')[-1]['run']['chat_id'], str(chat.pk))

    def test_should_keep_the_move_and_its_other_work_when_recording_fails(self) -> None:
        task = self.ticket(TaskStatus.SPECS)
        later = mock.Mock()

        with mock.patch.object(FlowActionRecord, 'queue', side_effect=RuntimeError('database hiccup')):
            with self.captureOnCommitCallbacks(execute=True):
                TaskService().set_task_status(actor=self.actor, task=task, status=TaskStatus.BUILD)
                transaction.on_commit(later)

        task.refresh_from_db()
        self.assertEqual(task.status, TaskStatus.BUILD)
        later.assert_called_once()

    def test_should_record_the_runs_when_an_event_cannot_be_built(self) -> None:
        task = self.ticket(TaskStatus.SPECS)

        with mock.patch(
            'apps.sprints.flow.serializers.flow_action_run_serializer.FlowActionRunSerializer',
            side_effect=RuntimeError('serializer bug'),
        ):
            self.move(task, TaskStatus.BUILD)

        self.assertEqual(task.flow_action_runs.get().status, FlowActionRunStatus.NOT_BUILT)

    def test_should_record_nothing_for_a_refused_move(self) -> None:
        task = self.ticket(TaskStatus.PLAN, approved=False)

        with self.assertRaises(Exception):
            self.move(task, TaskStatus.SPECS)

        self.assertFalse(task.flow_action_runs.exists())

    def test_should_show_a_member_the_ticket_lifecycle_oldest_first(self) -> None:
        task = self.ticket(TaskStatus.SPECS)
        self.move(task, TaskStatus.BUILD)
        client = APIClient()
        client.force_authenticate(self.owner)

        response = client.get(f'/api/flow/tickets/{task.pk}/lifecycle/')

        self.assertEqual(response.status_code, 200)
        self.assertEqual([run['action'] for run in response.data], ['StartTeammate'])

    def test_should_answer_404_to_somebody_not_on_the_project(self) -> None:
        task = self.ticket(TaskStatus.SPECS)
        client = APIClient()
        client.force_authenticate(seed_user('stranger@example.com'))

        self.assertEqual(client.get(f'/api/flow/tickets/{task.pk}/lifecycle/').status_code, 404)
