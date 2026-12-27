"""A Flow ticket's lifecycle as records and live events: each action a move runs is a `FlowActionRun`, queued, started
and finished, and the project's tabs hear `flow_step` and `flow_action` as it happens. A page reads the runs from
`GET /flow/tickets/{id}/lifecycle/`."""

from __future__ import annotations

from datetime import timedelta
from unittest import mock

from django.db import transaction
from django.utils import timezone
from rest_framework.test import APIClient

from apps.sprints.flow.__tests__._flow_case import FlowCase
from apps.sprints.flow.lifecycle.actions.action_result import ActionResult
from apps.sprints.flow.lifecycle.actions.flow_action_runner import FlowActionRunner
from apps.sprints.flow.lifecycle.stages.common.actions import StopTeammate
from apps.sprints.flow.lifecycle.stages.on_build.actions import StartTeammate
from apps.sprints.models import FlowActionRun, FlowActionRunStatus, FlowMoment, ProjectSession, TaskStatus
from apps.sprints.services.__tests__._factories import seed_user
from apps.sprints.services.tasks.task_service import TaskService
from apps.sprints.utils.enums import ProjectSessionKind

PUBLISH = 'apps.realtime_v2.RealtimeBus.sprint.publish'


class FlowLifecycleRunsTests(FlowCase):
    def setUp(self) -> None:
        super().setUp()
        self.placeholder_actions()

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
        task = self.ticket(TaskStatus.BUILD, approved=False)

        with mock.patch.object(StopTeammate, 'run', side_effect=RuntimeError('boom')):
            self.move(task, TaskStatus.PLAN)

        statuses = dict(task.flow_action_runs.values_list('action', 'status'))
        self.assertEqual(statuses['StopTeammate'], FlowActionRunStatus.FAILED)
        self.assertEqual(statuses['DraftIntent'], FlowActionRunStatus.NOT_BUILT)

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
            mock.patch.object(StartTeammate, 'run', return_value=ActionResult(chat=chat)),
        ):
            with mock.patch(PUBLISH) as publish:
                self.move(task, TaskStatus.BUILD)

        run = task.flow_action_runs.get()
        self.assertEqual((run.status, run.chat_id), (FlowActionRunStatus.DONE, chat.pk))

    def test_should_keep_the_move_and_its_runs_when_no_worker_takes_them(self) -> None:
        task = self.ticket(TaskStatus.SPECS)
        later = mock.Mock()
        self.run_actions.side_effect = RuntimeError('broker down')

        with self.captureOnCommitCallbacks(execute=True):
            TaskService().set_task_status(actor=self.actor, task=task, status=TaskStatus.BUILD)
            transaction.on_commit(later)

        task.refresh_from_db()
        self.assertEqual(task.status, TaskStatus.BUILD)
        later.assert_called_once()
        self.assertEqual(task.flow_action_runs.get().status, FlowActionRunStatus.QUEUED)

    def test_should_send_left_queued_runs_again_and_run_each_once(self) -> None:
        task = self.ticket(TaskStatus.SPECS)
        self.run_actions.side_effect = RuntimeError('broker down')
        self.move(task, TaskStatus.BUILD)
        FlowActionRun.objects.filter(task=task).update(created_at=timezone.now() - timedelta(minutes=10))
        self.run_actions.side_effect = None

        self.assertEqual(FlowActionRunner().recover(), 1)
        run = task.flow_action_runs.get()
        FlowActionRunner().run_ticket(task.pk)

        run.refresh_from_db()
        self.assertEqual(run.status, FlowActionRunStatus.NOT_BUILT)
        self.assertEqual(FlowActionRunner().recover(), 0)

    def test_should_fail_a_run_its_worker_left_running(self) -> None:
        task = self.ticket(TaskStatus.SPECS)
        self.run_actions.side_effect = RuntimeError('broker down')
        self.move(task, TaskStatus.BUILD)
        run = task.flow_action_runs.get()
        FlowActionRun.objects.filter(pk=run.pk).update(
            status=FlowActionRunStatus.RUNNING, started_at=timezone.now() - timedelta(hours=1)
        )

        with mock.patch(PUBLISH) as publish:
            self.assertEqual(FlowActionRunner().recover(), 1)

        run.refresh_from_db()
        self.assertEqual(run.status, FlowActionRunStatus.FAILED)
        self.assertIsNotNone(run.finished_at)
        self.assertEqual(self.sent(publish, 'flow_action')[-1]['run']['status'], FlowActionRunStatus.FAILED)

    def test_should_run_a_tickets_actions_one_worker_at_a_time_in_order(self) -> None:
        task = self.ticket(TaskStatus.SPECS)
        self.run_actions.side_effect = None
        self.move(task, TaskStatus.BUILD)
        with self.captureOnCommitCallbacks(execute=True):
            TaskService().set_task_status(actor=self.actor, task=task, status=TaskStatus.REVIEW, force=True)
        ran = []

        with mock.patch.object(
            FlowActionRunner,
            '_run_one',
            autospec=True,
            side_effect=lambda _, run: ran.append(run.action) or run.delete(),
        ):
            with (
                mock.patch(
                    'apps.sprints.flow.lifecycle.actions.flow_ticket_actions_lock.FlowTicketActionsLock.acquire',
                    return_value=False,
                ),
                mock.patch('apps.sprints.tasks.flow_run_actions.apply_async') as later,
            ):
                FlowActionRunner().run_ticket(task.pk)
            self.assertEqual(ran, [])
            later.assert_called_once_with((str(task.pk),), countdown=FlowActionRunner.BUSY_RETRY_SECONDS)

            FlowActionRunner().run_ticket(task.pk)

        written = ['StartTeammate', 'QueueReview']
        self.assertEqual(ran, written)

    def test_should_write_the_runs_with_the_move_in_the_order_moves_were_made(self) -> None:
        task = self.ticket(TaskStatus.SPECS)

        with self.captureOnCommitCallbacks(execute=False):
            TaskService().set_task_status(actor=self.actor, task=task, status=TaskStatus.BUILD)
            self.assertEqual(task.flow_action_runs.get().status, FlowActionRunStatus.QUEUED)
            type(task).objects.filter(pk=task.pk).update(spec_approved_at=None)
            task.refresh_from_db()
            TaskService().set_task_status(actor=self.actor, task=task, status=TaskStatus.SPECS, force=True)

        stages = list(task.flow_action_runs.order_by('created_at').values_list('action', flat=True))
        self.assertEqual(stages, ['StartTeammate', 'StopTeammate', 'DraftSpec', 'AskSpecApproval'])

    def test_should_show_an_agent_run_chat_only_to_its_person(self) -> None:
        other = self.people(2)[1]
        task = self.ticket(TaskStatus.SPECS)
        chat = ProjectSession.objects.create(project=self.project, user=self.owner, kind=ProjectSessionKind.AGENT)
        with (
            mock.patch.object(StartTeammate, 'built', True),
            mock.patch.object(StartTeammate, 'run', return_value=ActionResult(chat=chat)),
        ):
            with mock.patch(PUBLISH) as publish:
                self.move(task, TaskStatus.BUILD)

        self.assertIsNone(self.sent(publish, 'flow_action')[-1]['run']['chat_id'])
        for viewer, seen in ((self.owner, str(chat.pk)), (other, None)):
            client = APIClient()
            client.force_authenticate(viewer)
            response = client.get(f'/api/flow/tickets/{task.pk}/lifecycle/')
            self.assertEqual(response.data[0]['chat_id'], seen)
            self.assertEqual(response.data[0]['status'], FlowActionRunStatus.DONE)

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
