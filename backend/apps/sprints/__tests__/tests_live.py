"""What the project's tabs are sent as a ticket's work changes it."""

from __future__ import annotations

from unittest import mock

from django.test import TestCase

from apps.sprints.models import TaskRun, TaskRunState
from apps.sprints.services.__tests__._factories import actor_for, seed_teammate_task
from apps.sprints.services.live import TaskLive
from apps.sprints.services import TaskRunService
from apps.sprints.utils.enums import TaskRunKind

V2 = 'apps.realtime_v2.RealtimeBus'


class TaskLiveTests(TestCase):
    def setUp(self) -> None:
        self.user, self.project, self.task = seed_teammate_task()

    def test_should_send_the_ticket_as_it_is_saved_now(self) -> None:
        stale = self.task
        type(stale).objects.filter(pk=stale.pk).update(github_pr_number=8)

        with mock.patch(V2) as bus:
            TaskLive().publish(stale.pk)

        to, action = bus.task_live.publish.call_args_list[0].args
        sent = bus.task_live.publish.call_args_list[0].kwargs
        self.assertEqual((to, action, sent['task_id']), (self.project.id, 'task', str(self.task.pk)))
        self.assertEqual(sent['task']['github_pr_number'], 8)

    def test_should_leave_out_what_only_one_viewer_may_do(self) -> None:
        with mock.patch(V2) as bus:
            TaskLive().publish(self.task.pk)

        self.assertNotIn('capabilities', bus.task_live.publish.call_args_list[0].kwargs['task'])

    def test_should_not_let_a_failed_send_reach_the_work(self) -> None:
        with mock.patch(V2) as bus:
            bus.task_live.publish.side_effect = RuntimeError('no layer')
            TaskLive().publish(self.task.pk)


class RunSendsTheTicketTests(TestCase):
    def test_should_send_the_ticket_when_a_turn_is_queued(self) -> None:
        user, _, task = seed_teammate_task()

        with mock.patch('apps.sprints.services.runs.task_run_service.TaskRunService.dispatch'), \
                mock.patch('apps.sprints.services.live.TaskLive.publish') as publish, \
                self.captureOnCommitCallbacks(execute=True):
            TaskRunService().start(actor=actor_for(user), task=task)

        publish.assert_any_call(task.pk)
        self.assertTrue(TaskRun.objects.filter(task=task, kind=TaskRunKind.TURN, state=TaskRunState.QUEUED).exists())


class SprintLiveTests(TestCase):
    """Everything a recorded change touched is sent, whole, once it commits."""

    def setUp(self) -> None:
        self.user, self.project, self.task = seed_teammate_task()
        self.actor = actor_for(self.user)

    def _send(self, change):
        with mock.patch(V2) as bus, self.captureOnCommitCallbacks(execute=True):
            change()
        return bus

    @staticmethod
    def _actions(topic) -> list[str]:
        return [call.args[1] for call in topic.publish.call_args_list]

    @staticmethod
    def _of(topic, action: str) -> dict:
        return next(call.kwargs for call in topic.publish.call_args_list if call.args[1] == action)

    def test_should_send_the_projects_sprints_the_pulse_and_the_feeds(self) -> None:
        from apps.sprints.services import TaskService

        bus = self._send(lambda: TaskService().set_task_status(actor=self.actor, task=self.task, status='in_progress'))

        self.assertEqual(self._actions(bus.sprint), ['sprints', 'pulse', 'activity'])
        sprints = self._of(bus.sprint, 'sprints')
        self.assertEqual([sprint['id'] for sprint in sprints['sprints']], [str(self.task.sprint_id)])
        self.assertTrue(sprints['at'])
        activity = self._of(bus.sprint, 'activity')
        self.assertEqual(activity['sprint_feed']['results'][0]['action'], 'task_status_changed')
        self.assertEqual(activity['task_feed']['count'], 1)

    def test_should_send_the_ticket_and_every_ticket_on_its_sprint(self) -> None:
        from apps.sprints.services import TaskService

        bus = self._send(lambda: TaskService().set_task_status(actor=self.actor, task=self.task, status='in_progress'))

        self.assertEqual(self._actions(bus.task_live), ['task', 'tasks'])
        tickets = self._of(bus.task_live, 'tasks')
        self.assertEqual([t['status'] for t in tickets['tasks']], ['in_progress'])
        self.assertNotIn('capabilities', tickets['tasks'][0])

    def test_should_send_a_sprint_without_the_ticket_it_deleted(self) -> None:
        from apps.sprints.services import TaskService

        bus = self._send(lambda: TaskService().delete_task(actor=self.actor, task=self.task))

        self.assertEqual(self._actions(bus.task_live), ['tasks'])
        self.assertEqual(self._of(bus.task_live, 'tasks')['tasks'], [])

    def test_should_send_both_sprints_when_a_ticket_is_carried_over(self) -> None:
        from apps.sprints.models import Sprint, SprintEvent, SprintEventAction
        from apps.sprints.services.live import SprintLive

        source = self.task.sprint
        target = Sprint.objects.create(
            project=self.project, name='Next', code='NXT', number=2,
            start_date=source.start_date, end_date=source.end_date,
        )
        self.task.sprint = target
        self.task.save()
        event = SprintEvent.objects.create(
            sprint=source, task=self.task, action=SprintEventAction.TASK_CARRIED_OVER,
            payload={'task_id': str(self.task.pk), 'from_sprint_id': str(source.pk), 'to_sprint_id': str(target.pk)},
        )

        with mock.patch(V2) as bus:
            SprintLive().recorded(event.pk)

        sent = {call.kwargs['sprint_id'] for call in bus.task_live.publish.call_args_list if call.args[1] == 'tasks'}
        self.assertEqual(sent, {str(source.pk), str(target.pk)})

    def test_should_send_the_rest_when_one_part_fails(self) -> None:
        from apps.sprints.models import SprintEvent, SprintEventAction
        from apps.sprints.services.live import SprintLive

        event = SprintEvent.objects.create(sprint=self.task.sprint, task=self.task, action=SprintEventAction.TASK_UPDATED)

        with mock.patch(V2) as bus, \
                mock.patch('apps.sprints.services.sprint.team_pulse_service.TeamPulseService.get_pulse', side_effect=RuntimeError):
            SprintLive().recorded(event.pk)

        self.assertEqual(self._actions(bus.sprint), ['sprints', 'activity'])
        self.assertEqual(self._actions(bus.task_live), ['task', 'tasks'])
