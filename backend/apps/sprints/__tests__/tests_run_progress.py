"""A run's steps, on their way to the studio.

The narrative and the trail are two readers of one stream: the ticket
thread shows one line at a time, rewritten as the work moves, and the
studio's panel keeps every line. Neither knows about the other, which
is the thing worth pinning — a tap that swallowed events would leave
the thread showing the opening line forever.
"""

from __future__ import annotations

from datetime import date
from unittest import mock

from django.test import SimpleTestCase, TestCase

from apps.projects.models import (
    Archetype, Project, SetupPath, Specialization,
)
from apps.realtime_v2.audience import Audience
from apps.users.models import CustomUser

from apps.sprints.models import (
    Sprint, SprintStatus, Task, TaskRun, TaskRunState,
    TaskRunTrail,
)
from apps.sprints.serializers.task import TaskRunSerializer
from apps.sprints.services import TaskRunService
from apps.sprints.services.task_work.steps import TurnStep
from services.developer.progress import RunProgress, RunTrail


class RunProgressTests(SimpleTestCase):
    def _progress(self):
        trail = mock.Mock()
        trail.push.return_value = 1
        return RunProgress(
            key='run-1', project_id='p-1', task_id='t-1', trail=trail,
        ), trail

    def test_should_be_the_run_kind(self) -> None:
        """The panel and the socket both route on this, and a run's
        steps must not land on a review's panel."""
        self.assertEqual(RunProgress.kind, 'run')
        self.assertNotEqual(RunProgress.kind, 'review')

    def test_should_pass_every_event_on_while_recording_it(self) -> None:
        """The thread is downstream of this. A tap that consumed the
        stream would leave it showing "working" forever."""
        progress, trail = self._progress()
        events = [
            {'kind': 'tool', 'name': 'Read', 'summary': 'file_path=a.py'},
            {'kind': 'done', 'text': 'Wrote it.'},
        ]

        with mock.patch.object(RunProgress, '_publish'):
            seen = list(progress.watching(iter(events)))

        self.assertEqual(seen, events)
        self.assertEqual(trail.push.call_count, 1)

    def test_should_key_its_steps_by_the_run_not_the_ticket(self) -> None:
        """A ticket can be run several times, and the second attempt's
        panel must not open showing the first one's lines."""
        progress, trail = self._progress()

        with mock.patch.object(RunProgress, '_publish'):
            progress.note('starting the sandbox')

        self.assertEqual(
            trail.push.call_args.args, ('run-1', 'starting the sandbox'),
        )


class RunStepsInTheRowTests(TestCase):
    """What a studio opened four minutes in is drawn from."""

    def setUp(self) -> None:
        user = CustomUser.objects.create_user(
            email='o@example.com', password='x', first_name='O',
        )
        project = Project.objects.create(
            user=user, name='P', archetype=Archetype.STARTUP_SENIOR,
            specialization=Specialization.FULLSTACK,
            setup_path=SetupPath.NEW,
        )
        sprint = Sprint.objects.create(
            project=project, number=1, code='TST', name='S',
            status=SprintStatus.ACTIVE,
            start_date=date(2026, 5, 1), end_date=date(2026, 5, 15),
        )
        task = Task.objects.create(sprint=sprint, code='TST-001', title='T')
        self.run = TaskRun.objects.create(task=task, agent_slug='tunde')

    def test_should_carry_the_trail_on_the_row(self) -> None:
        from services.developer.progress import TrailStep

        with mock.patch(
            'services.developer.progress.RunTrail',
        ) as trail_cls:
            trail_cls.return_value.for_key.return_value = [
                TrailStep(seq=1, line='reading `api/views.py`'),
            ]
            data = TaskRunSerializer(self.run).data

        self.assertEqual(data['steps'], [
            {'seq': 1, 'line': 'reading `api/views.py`', 'kind': 'step', 'at': None, 'ref': ''},
        ])

    def test_should_show_nothing_when_the_trail_cannot_be_read(
        self,
    ) -> None:
        """A panel with nothing in it is the honest answer, and it must
        not be what fails a request for the run."""
        with mock.patch(
            'services.developer.progress.RunTrail',
        ) as trail_cls:
            trail_cls.return_value.for_key.return_value = []

            self.assertEqual(TaskRunSerializer(self.run).data['steps'], [])

    def test_should_ask_the_run_kind_for_the_trail(self) -> None:
        self.assertEqual(RunTrail()._kind, 'run')

    def test_should_read_the_kept_steps_before_redis(self) -> None:
        TaskRunTrail.objects.create(run=self.run, steps=[{'seq': 1, 'line': 'kept on the row', 'kind': 'step', 'at': None}])
        with mock.patch('services.developer.progress.RunTrail') as trail_cls:
            data = TaskRunSerializer(self.run).data

        trail_cls.return_value.for_key.assert_not_called()
        self.assertEqual([step['line'] for step in data['steps']], ['kept on the row'])

    def test_should_move_the_steps_into_the_database_as_the_run_ends(self) -> None:
        from services.developer.progress import TrailStep

        with mock.patch('services.developer.progress.RunTrail') as trail_cls, \
                mock.patch.object(TaskRunService, 'announce'), \
                self.captureOnCommitCallbacks(execute=True):
            trail_cls.return_value.for_key.return_value = [TrailStep(seq=1, line='ran the tests', kind='step', ref='toolu_1')]
            trail_cls.return_value.outputs.return_value = {'toolu_1': '3 passed'}
            trail_cls.return_value.files.return_value = {}
            TaskRunService().mark(self.run, 'succeeded')

        kept = TaskRunTrail.objects.get(run=self.run)
        self.assertEqual([step['line'] for step in kept.steps], ['ran the tests'])
        self.assertEqual(kept.outputs, {'toolu_1': '3 passed'})
        trail_cls.return_value.clear.assert_called_once_with(self.run.pk)

    def test_should_keep_a_printed_binary_file_without_its_nul_characters(self) -> None:
        from services.developer.progress import TrailStep

        with mock.patch('services.developer.progress.RunTrail') as trail_cls, \
                mock.patch.object(TaskRunService, 'announce'), \
                self.captureOnCommitCallbacks(execute=True):
            trail_cls.return_value.for_key.return_value = [TrailStep(seq=1, line='cat icon.png', kind='step', ref='toolu_1')]
            trail_cls.return_value.outputs.return_value = {'toolu_1': '\x89PNG\r\n\x1a\n\x00\x00IHDR'}
            trail_cls.return_value.files.return_value = {}
            TaskRunService().mark(self.run, 'succeeded')

        self.assertEqual(TaskRunTrail.objects.get(run=self.run).outputs, {'toolu_1': '\x89PNG\r\n\x1a\nIHDR'})

    def test_should_add_to_what_was_kept_when_marked_again(self) -> None:
        """A stopped run the worker then settles must not lose its history."""
        from services.developer.progress import TrailStep

        TaskRunTrail.objects.create(
            run=self.run, steps=[{'seq': 1, 'line': 'first', 'kind': 'step', 'at': None, 'ref': 'toolu_1'}],
            outputs={'toolu_1': 'ok', 'toolu_gone': 'x'},
        )
        with mock.patch('services.developer.progress.RunTrail') as trail_cls, \
                mock.patch.object(TaskRunService, 'announce'):
            trail_cls.return_value.for_key.return_value = [TrailStep(seq=2, line='second', kind='step', ref='toolu_2')]
            trail_cls.return_value.outputs.return_value = {'toolu_2': 'done'}
            trail_cls.return_value.files.return_value = {}
            TaskRunService().mark(self.run, 'failed')

        kept = TaskRunTrail.objects.get(run=self.run)
        self.assertEqual([step['line'] for step in kept.steps], ['first', 'second'])
        self.assertEqual(kept.outputs, {'toolu_1': 'ok', 'toolu_2': 'done'})

    def test_should_keep_what_was_kept_when_redis_has_none(self) -> None:
        TaskRunTrail.objects.create(run=self.run, steps=[{'seq': 1, 'line': 'kept on the row', 'kind': 'step', 'at': None}])
        with mock.patch('services.developer.progress.RunTrail') as trail_cls, \
                mock.patch.object(TaskRunService, 'announce'), \
                self.captureOnCommitCallbacks(execute=True):
            trail_cls.return_value.for_key.return_value = []
            TaskRunService().mark(self.run, 'failed')

        kept = TaskRunTrail.objects.get(run=self.run)
        self.assertEqual([step['line'] for step in kept.steps], ['kept on the row'])
        trail_cls.return_value.clear.assert_not_called()


class RunPhaseTests(TestCase):
    """Where the run has got to, which is what the route diagram draws.

    The complaint this answers: every column the diagram read lived on
    the *ticket*, and none of them move until a run finishes — so the
    picture was identical from the first second to the last.
    """

    def setUp(self) -> None:
        user = CustomUser.objects.create_user(
            email='o@example.com', password='x', first_name='O',
        )
        project = Project.objects.create(
            user=user, name='P', archetype=Archetype.STARTUP_SENIOR,
            specialization=Specialization.FULLSTACK,
            setup_path=SetupPath.NEW,
        )
        sprint = Sprint.objects.create(
            project=project, number=1, code='TST', name='S',
            status=SprintStatus.ACTIVE,
            start_date=date(2026, 5, 1), end_date=date(2026, 5, 15),
        )
        task = Task.objects.create(sprint=sprint, code='TST-001', title='T')
        self.run = TaskRun.objects.create(
            task=task, agent_slug='tunde', state=TaskRunState.RUNNING,
        )
        self.service = TaskRunService()

    def test_should_write_down_each_phase_as_it_passes(self) -> None:
        from apps.sprints.models import RunPhase

        events = [
            {'kind': 'phase', 'name': RunPhase.WRITING},
            {'kind': 'tool', 'name': 'Read', 'summary': 'file_path=a.py'},
            {'kind': 'phase', 'name': RunPhase.LANDING},
        ]

        with mock.patch.object(TaskRunService, 'announce'):
            list(TurnStep(self.service)._tracked(self.run, iter(events)))

        self.run.refresh_from_db()
        self.assertEqual(self.run.phase, RunPhase.LANDING)

    def test_should_keep_the_phase_events_to_itself(self) -> None:
        """Nothing downstream renders one — the thread shows sentences
        and the trail keeps them — and an event nobody reads is one
        more shape every consumer has to ignore."""
        events = [
            {'kind': 'phase', 'name': 'writing'},
            {'kind': 'tool', 'name': 'Read', 'summary': 'file_path=a.py'},
        ]

        with mock.patch.object(TaskRunService, 'announce'):
            seen = list(TurnStep(self.service)._tracked(self.run, iter(events)))

        self.assertEqual([e['kind'] for e in seen], ['tool'])

    def test_should_ignore_a_phase_it_does_not_know(self) -> None:
        """A newer producer must not write a value the drawing cannot
        read."""
        with mock.patch.object(TaskRunService, 'announce'):
            list(TurnStep(self.service)._tracked(
                self.run, iter([{'kind': 'phase', 'name': 'polishing'}]),
            ))

        self.run.refresh_from_db()
        self.assertEqual(self.run.phase, '')

    def test_should_tell_the_project_every_time_it_moves(self) -> None:
        with mock.patch.object(TaskRunService, 'announce') as announce, \
                self.captureOnCommitCallbacks(execute=True):
            list(TurnStep(self.service)._tracked(self.run, iter([
                {'kind': 'phase', 'name': 'writing'},
                {'kind': 'phase', 'name': 'landing'},
            ])))

        self.assertEqual(announce.call_count, 2)

    def test_should_clear_the_phase_when_the_run_ends(self) -> None:
        """A finished run's position is its state. A phase left behind
        would draw it as still going."""
        from apps.sprints.models import RunPhase

        with mock.patch.object(TaskRunService, 'announce'):
            self.service.mark(self.run, TaskRunState.RUNNING,
                               phase=RunPhase.LANDING)
            self.service.mark(self.run, TaskRunState.SUCCEEDED)

        self.run.refresh_from_db()
        self.assertEqual(self.run.phase, '')

    def test_should_announce_every_state_change(self) -> None:
        """Announced from the one writer every ending goes through, so
        there is no call site left to forget."""
        with mock.patch.object(TaskRunService, 'announce') as announce:
            with self.captureOnCommitCallbacks(execute=True):
                self.service.mark(self.run, TaskRunState.SUCCEEDED)

        announce.assert_called_once_with(self.run, ticket=True)

    def test_should_send_only_the_run_when_it_moves_within_its_state(self) -> None:
        from apps.sprints.models import RunPhase

        with mock.patch.object(TaskRunService, 'announce') as announce:
            with self.captureOnCommitCallbacks(execute=True):
                self.service.mark(self.run, TaskRunState.RUNNING, phase=RunPhase.WRITING)

        announce.assert_called_once_with(self.run, ticket=False)

    def test_should_keep_a_stopped_run_stopped_whatever_the_worker_holds(self) -> None:
        from apps.sprints.models import RunPhase

        TaskRun.objects.filter(pk=self.run.pk).update(state=TaskRunState.CANCELLED)

        with mock.patch.object(TaskRunService, 'announce') as announce:
            self.service.mark(self.run, TaskRunState.RUNNING, phase=RunPhase.WRITING)

        self.run.refresh_from_db()
        self.assertEqual(self.run.state, TaskRunState.CANCELLED)
        announce.assert_not_called()

    def test_should_write_only_what_it_changes(self) -> None:
        TaskRun.objects.filter(pk=self.run.pk).update(summary='What I did')

        with mock.patch.object(TaskRunService, 'announce'):
            self.service.mark(self.run, TaskRunState.SUCCEEDED)

        self.run.refresh_from_db()
        self.assertEqual(self.run.summary, 'What I did')
        self.assertEqual(self.run.state, TaskRunState.SUCCEEDED)

    def test_should_carry_the_phase_on_the_row(self) -> None:
        from apps.sprints.models import RunPhase

        with mock.patch.object(TaskRunService, 'announce'):
            self.service.mark(self.run, TaskRunState.RUNNING,
                               phase=RunPhase.WRITING)

        with mock.patch(
            'services.developer.progress.RunTrail',
        ) as trail_cls:
            trail_cls.return_value.for_key.return_value = []

            self.assertEqual(
                TaskRunSerializer(self.run).data['phase'], RunPhase.WRITING,
            )



V2_SINK = 'apps.realtime_v2.publisher.ChannelPublisher.publish'


class RunOnV2Tests(TestCase):
    """The same moves and steps on the v2 socket, carrying state rather than a cue to refetch."""

    setUp = RunPhaseTests.setUp

    def test_should_send_the_whole_run_to_its_project_when_it_moves(self) -> None:
        from apps.sprints.models import RunPhase

        self.run.phase = RunPhase.WRITING
        self.run.branch = 'tunde/tst-001'
        self.run.save()

        with mock.patch(V2_SINK) as publish, mock.patch(
            'services.developer.progress.RunTrail',
        ) as trail_cls:
            trail_cls.return_value.for_key.return_value = []
            self.service.announce(self.run)

        sent = {call.args[2]['action']: call.args for call in publish.call_args_list}
        # The run, the ticket as the run left it with its sprint's list,
        # each member's own open tickets, who is working now, and its chats.
        self.assertEqual(set(sent), {'moved', 'task', 'tasks', 'mine', 'working', 'chats'})
        channel, event, data = sent['moved']
        self.assertEqual(channel.name, f'project:{self.run.task.sprint.project_id}')
        self.assertEqual(event, 'task_work')
        self.assertNotIn('capabilities', sent['task'][2]['task'])
        self.assertEqual([run['run_id'] for run in sent['working'][2]['runs']], [str(self.run.pk)])
        self.assertEqual(data['task_id'], str(self.run.task_id))
        self.assertEqual(data['run']['id'], str(self.run.pk))
        self.assertEqual(data['run']['phase'], RunPhase.WRITING)
        self.assertEqual(data['run']['state'], TaskRunState.RUNNING)
        self.assertEqual(data['run']['branch'], 'tunde/tst-001')

    def test_should_announce_a_run_the_moment_it_is_queued_and_when_it_is_stopped(self) -> None:
        from apps.sprints.services.actor import ActorContext

        task = self.run.task
        project = task.sprint.project
        project.repo_full_name = 'acme/app'
        project.save()
        task.assignee_agent_slug = 'tunde'
        task.assignee_user = project.user
        task.save()
        self.run.state = TaskRunState.SUCCEEDED
        self.run.save()
        actor = ActorContext(user=project.user)

        with mock.patch.object(
            Project, 'allows_ai_teammates', new_callable=mock.PropertyMock, return_value=True,
        ), mock.patch.object(TaskRunService, 'dispatch'), \
                mock.patch.object(TaskRunService, 'tear_down'), \
                mock.patch.object(TaskRunService, 'announce') as announce:
            with self.captureOnCommitCallbacks(execute=True):
                queued = self.service.start(actor=actor, task=task)
            with self.captureOnCommitCallbacks(execute=True):
                self.service.stop(actor=actor, task=task)

        announced = [call.args[0] for call in announce.call_args_list]
        self.assertEqual([run.pk for run in announced], [queued.pk, queued.pk])
        self.assertEqual(announced[-1].state, TaskRunState.CANCELLED)

    def test_should_not_let_a_failed_v2_send_stop_the_run(self) -> None:
        with mock.patch(V2_SINK, side_effect=RuntimeError('no layer')):
            self.service.announce(self.run)  # no exception

    def test_should_send_a_run_step_to_its_chat_owner_on_its_project(self) -> None:
        trail = mock.Mock()
        trail.push.return_value = 4
        progress = RunProgress(key='run-1', project_id='p-1', task_id='t-1', owner_id=5, trail=trail)

        with mock.patch(V2_SINK) as publish:
            progress.note('Cloning the repository.')

        channel, event, data = publish.call_args.args
        self.assertEqual(publish.call_args.kwargs['audience'], Audience.only(5))
        self.assertEqual(channel.name, 'project:p-1')
        self.assertEqual(event, 'task_work')
        at = data.pop('at')
        self.assertEqual(data, {
            'action': 'step', 'run_id': 'run-1', 'task_id': 't-1',
            'line': 'Cloning the repository.', 'seq': 4, 'kind': 'step', 'ref': '',
        })
        self.assertEqual(at, trail.push.call_args.kwargs['at'])

    def test_should_send_run_moves_and_steps_on_v2_only(self) -> None:
        trail = mock.Mock()
        trail.push.return_value = 1
        progress = RunProgress(key='run-1', project_id='p-1', trail=trail)

        with mock.patch('apps.realtime.bus.RealtimeBus.publish_now') as v1, mock.patch(V2_SINK):
            self.service.announce(self.run)
            progress.note('Cloning the repository.')

        v1.assert_not_called()

    def test_should_send_review_steps_on_v2_only(self) -> None:
        from services.developer.progress import ReviewProgress

        trail = mock.Mock()
        trail.push.return_value = 1
        progress = ReviewProgress(project_id='p-1', pr_number=12, trail=trail)

        with mock.patch(V2_SINK) as publish, mock.patch('apps.realtime.bus.RealtimeBus.publish_now') as v1:
            progress.note('Reading the diff.')

        _, event, data = publish.call_args.args
        self.assertEqual((event, data['action'], data['pr_number']), ('code_review_step', 'step', 12))
        v1.assert_not_called()

    def test_should_not_let_a_failed_step_send_stop_the_work(self) -> None:
        trail = mock.Mock()
        trail.push.return_value = 1
        progress = RunProgress(key='run-1', project_id='p-1', trail=trail)

        with mock.patch(V2_SINK, side_effect=RuntimeError('no layer')):
            progress.note('Cloning the repository.')  # no exception
