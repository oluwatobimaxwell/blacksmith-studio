"""Stopping a run, and what must not undo it.

There is no polite interrupt: the worker is blocked on a stream from
an agent inside a container, so the container going away is what ends
it. Which means the worker settles the row a moment later, with
whatever it made of a dead stream — and the interesting tests here are
the ones about that arriving after the fact.
"""

from __future__ import annotations

from datetime import date
from unittest import mock

from django.test import TestCase
from rest_framework.test import APITestCase

from apps.projects.models import (
    Archetype, Project, SetupPath, Specialization,
)
from apps.users.models import CustomUser

from apps.sprints.models import (
    Sprint, SprintEvent, SprintEventAction, SprintStatus, Task, TaskRun,
    TaskRunState,
)
from apps.sprints.services import TaskRunService
from apps.sprints.services.task_work.steps import TurnStep
from apps.sprints.services.actor import ActorContext
from apps.sprints.services.exceptions import TaskMutationError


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
    task = Task.objects.create(sprint=sprint, code='TST-001', title='A ticket')
    return user, project, sprint, task


class StopRunTests(TestCase):
    def setUp(self) -> None:
        self.user, self.project, self.sprint, self.task = _seed()
        self.actor = ActorContext(user=self.user)
        self.service = TaskRunService()

    def _run(self, state: str = TaskRunState.RUNNING) -> TaskRun:
        return TaskRun.objects.create(
            task=self.task, agent_slug='tunde', state=state,
        )

    def test_should_mark_the_run_stopped(self) -> None:
        run = self._run()

        with mock.patch.object(TaskRunService, 'tear_down'):
            self.service.stop(actor=self.actor, task=self.task)

        run.refresh_from_db()
        self.assertEqual(run.state, TaskRunState.CANCELLED)
        self.assertIsNotNone(run.ended_at)

    def test_should_take_the_container_away(self) -> None:
        """Stopping means discarding the container. Nothing the worker
        checks between steps would be reached for minutes.

        After commit, not during: the worker reads the row to know it
        was stopped, and a tear-down that fires from inside the
        transaction can beat the row it is meant to follow."""
        self._run()

        with mock.patch.object(TaskRunService, 'tear_down') as tear_down:
            with self.captureOnCommitCallbacks(execute=True):
                self.service.stop(actor=self.actor, task=self.task)

        tear_down.assert_called_once_with(self.task)

    def test_should_refuse_when_nothing_is_running(self) -> None:
        with self.assertRaises(TaskMutationError):
            self.service.stop(actor=self.actor, task=self.task)

    def test_should_stop_a_run_that_never_got_a_worker(self) -> None:
        """Queued is live. There is no container yet, and the row
        saying so is what stops the worker when it picks it up."""
        run = self._run(state=TaskRunState.QUEUED)

        with mock.patch.object(TaskRunService, 'tear_down'):
            self.service.stop(actor=self.actor, task=self.task)

        run.refresh_from_db()
        self.assertEqual(run.state, TaskRunState.CANCELLED)

    def test_should_record_that_the_run_ended(self) -> None:
        """The bar and its drawer are drawn off this event."""
        self._run()

        with mock.patch.object(TaskRunService, 'tear_down'):
            self.service.stop(actor=self.actor, task=self.task)

        self.assertTrue(
            SprintEvent.objects.filter(
                task=self.task,
                action=SprintEventAction.TASK_RUN_FINISHED,
            ).exists(),
        )

    def test_should_let_the_ticket_be_run_again(self) -> None:
        """A stopped run is history, so nothing blocks the next one."""
        self._run()

        with mock.patch.object(TaskRunService, 'tear_down'):
            self.service.stop(actor=self.actor, task=self.task)

        self.assertIsNone(self.service.live_run_for(self.task))


class StopIsFinalTests(TestCase):
    """What the worker does a moment later, having found a dead
    stream. From where it stands something broke — and it must not be
    allowed to say so over the top of what actually happened."""

    def setUp(self) -> None:
        _, _, _, self.task = _seed()
        self.run = TaskRun.objects.create(
            task=self.task, agent_slug='tunde',
            state=TaskRunState.CANCELLED, message='Stopped before it '
            'finished.',
        )
        self.service = TaskRunService()

    def test_should_not_let_a_late_failure_rewrite_a_stop(self) -> None:
        self.service.mark(
            self.run, TaskRunState.FAILED, message='The stream died.',
        )

        self.run.refresh_from_db()
        self.assertEqual(self.run.state, TaskRunState.CANCELLED)
        self.assertEqual(self.run.message, 'Stopped before it finished.')

    def test_should_not_let_a_late_success_rewrite_a_stop(self) -> None:
        """The race worth naming: a stop landing as the run finishes.
        The person asked for this to go away, and the row says so."""
        self.service.mark(self.run, TaskRunState.SUCCEEDED)

        self.run.refresh_from_db()
        self.assertEqual(self.run.state, TaskRunState.CANCELLED)

    def test_should_tell_the_thread_it_was_stopped(self) -> None:
        """Rather than reporting a fault nobody has to chase."""
        said = TurnStep(self.service)._settle(self.run, None)

        self.assertEqual(said, 'Stopped before it finished.')
        self.run.refresh_from_db()
        self.assertEqual(self.run.state, TaskRunState.CANCELLED)

    def test_should_do_nothing_when_the_worker_picks_up_a_stopped_run(
        self,
    ) -> None:
        """Stopped while it sat in the queue. No container, nothing to
        write, and the agent must not be reached at all."""
        result = self.service.execute(self.run)

        self.assertFalse(result['ok'])
        self.assertFalse(result['busy'])
        self.assertEqual(result['state'], TaskRunState.CANCELLED)


class StopRunEndpointTests(APITestCase):
    def setUp(self) -> None:
        self.user, _, _, self.task = _seed()
        self.client.force_authenticate(self.user)
        self.url = f'/api/tasks/{self.task.pk}/run/stop/'

    def test_should_refuse_an_anonymous_caller(self) -> None:
        self.client.force_authenticate(None)

        self.assertEqual(self.client.post(self.url).status_code, 401)

    def test_should_answer_with_the_stopped_run(self) -> None:
        TaskRun.objects.create(
            task=self.task, agent_slug='tunde', state=TaskRunState.RUNNING,
        )

        with mock.patch.object(TaskRunService, 'tear_down'):
            r = self.client.post(self.url)

        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.json()['state'], TaskRunState.CANCELLED)

    def test_should_say_plainly_when_there_is_nothing_to_stop(self) -> None:
        r = self.client.post(self.url)

        self.assertEqual(r.status_code, 400)
        self.assertIn('Nothing is running', str(r.json()))
