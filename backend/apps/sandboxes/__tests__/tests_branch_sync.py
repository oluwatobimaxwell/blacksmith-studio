"""A ticket's sandbox against its branch on GitHub, and bringing the two in step."""

from __future__ import annotations

from contextlib import contextmanager
from unittest.mock import patch

from django.core.cache import cache
from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from services.developer.container import BranchState

from apps.sprints.models import RunPhase, TaskRun, TaskRunState

from apps.sandboxes.enums import SandboxState
from apps.sandboxes.models import Sandbox
from apps.sandboxes.services import BranchSync, MachineReads, SandboxService
from apps.sandboxes.__tests__._factories import seed_task


def _state(**fields) -> BranchState:
    return BranchState(**{
        'head': 'abc', 'uncommitted': 0, 'ahead': 0, 'behind': 0,
        'on_github': True, 'fetched': True, 'on_branch': True, **fields,
    })


class FakeTree:
    """The sandbox's git, as `BranchSync` uses it: each read answers the next state given."""

    def __init__(self, *states: BranchState, fast_forwards: bool = True) -> None:
        self.states = list(states)
        self.fast_forwards = fast_forwards
        self.calls: list[str] = []

    def branch_state(self, url: str, branch: str, *, fetch: bool = True) -> BranchState:
        self.calls.append('read' if fetch else 'count')
        return self.states.pop(0) if len(self.states) > 1 else self.states[0]

    def commit_work(self, message: str, *, author: str, email: str) -> str:
        self.calls.append('commit')
        return 'def'

    def fast_forward(self, branch: str) -> bool:
        self.calls.append('fast_forward')
        return self.fast_forwards

    def push(self, branch: str, *, remote: str = 'origin') -> None:
        self.calls.append(f'push {remote}')


@contextmanager
def _gate(record, *, branch: str = ''):
    yield 'http://gate/token'


class BranchSyncTests(TestCase):
    def setUp(self) -> None:
        cache.clear()
        self.task = seed_task()
        self.task.github_branch = 'atl-7-reviews'
        self.task.save(update_fields=['github_branch'])
        self.machine = Sandbox.objects.create(
            project=self.task.sprint.project, task=self.task, state=SandboxState.READY,
            container_id='c1', endpoint='http://bsx:8766',
        )

    def _with(self, tree: FakeTree):
        attach = patch.object(SandboxService, 'attach', return_value=tree)
        gate = patch.object(SandboxService, 'through_gate', side_effect=_gate)
        sent = patch('apps.realtime_v2.RealtimeBus.task_live')
        for each in (attach, gate, sent):
            each.start()
            self.addCleanup(each.stop)

    def _snapshot(self):
        return BranchSync().snapshot(self.task, BranchSync.machine(self.task))

    def test_should_say_nothing_is_running_without_a_machine(self) -> None:
        self.machine.state = SandboxState.FINISHED
        self.machine.save(update_fields=['state'])

        snapshot = self._snapshot()

        self.assertIsNone(snapshot['sandbox_id'])
        self.assertIsNone(snapshot['state'])

    def test_should_keep_what_it_read_for_the_page(self) -> None:
        self._with(FakeTree(_state(ahead=2)))

        BranchSync().read(self.task)
        snapshot = self._snapshot()

        self.assertEqual(snapshot['sandbox_id'], str(self.machine.pk))
        self.assertEqual(snapshot['state']['ahead'], 2)
        self.assertEqual(snapshot['branch'], 'atl-7-reviews')

    def test_should_not_show_a_reading_of_a_machine_since_replaced(self) -> None:
        self._with(FakeTree(_state(ahead=2)))
        BranchSync().read(self.task)
        self.machine.state = SandboxState.FINISHED
        self.machine.save(update_fields=['state'])
        Sandbox.objects.create(
            project=self.task.sprint.project, task=self.task, state=SandboxState.READY,
            container_id='c2', endpoint='http://bsx:8767',
        )

        self.assertIsNone(self._snapshot()['state'])

    def test_should_push_commits_github_does_not_have(self) -> None:
        tree = FakeTree(_state(ahead=1), _state())
        self._with(tree)

        snapshot = BranchSync().sync(self.task)

        self.assertIn('push http://gate/token', tree.calls)
        self.assertEqual(snapshot['error'], '')
        self.assertEqual(snapshot['state']['ahead'], 0)

    def test_should_commit_what_was_not_committed_then_push_it(self) -> None:
        tree = FakeTree(_state(uncommitted=3), _state(ahead=1), _state())
        self._with(tree)

        BranchSync().sync(self.task)

        self.assertEqual(tree.calls, ['read', 'commit', 'count', 'push http://gate/token', 'read'])

    def test_should_take_commits_that_add_on_top_without_pushing(self) -> None:
        tree = FakeTree(_state(behind=2), _state())
        self._with(tree)

        BranchSync().sync(self.task)

        self.assertIn('fast_forward', tree.calls)
        self.assertFalse(any(call.startswith('push') for call in tree.calls))

    def test_should_leave_two_histories_that_both_moved_to_the_teammate(self) -> None:
        tree = FakeTree(_state(ahead=1, behind=1))
        self._with(tree)

        snapshot = BranchSync().sync(self.task)

        self.assertIn('merge', snapshot['error'])
        self.assertEqual(tree.calls, ['read'])

    def test_should_refuse_while_the_teammate_is_replying(self) -> None:
        TaskRun.objects.create(task=self.task, agent_slug='tunde', state=TaskRunState.RUNNING, phase=RunPhase.WRITING)

        self.assertIn('finished this reply', BranchSync().refusal(self.task, BranchSync.machine(self.task)))

    def test_should_allow_it_between_replies(self) -> None:
        TaskRun.objects.create(task=self.task, agent_slug='tunde', state=TaskRunState.RUNNING, phase=RunPhase.READY)

        self.assertEqual(BranchSync().refusal(self.task, BranchSync.machine(self.task)), '')


class BranchSyncViewTests(TestCase):
    def setUp(self) -> None:
        cache.clear()
        self.task = seed_task()
        self.client = APIClient()
        self.client.force_authenticate(self.task.sprint.project.user)
        Sandbox.objects.create(
            project=self.task.sprint.project, task=self.task, state=SandboxState.READY,
            container_id='c1', endpoint='http://bsx:8766',
        )

    def test_should_ask_for_one_reading_however_many_pages_ask(self) -> None:
        cache.clear()
        with patch('apps.sandboxes.tasks.read_machine.delay') as read:
            MachineReads().ask(self.task, None)
            MachineReads().ask(self.task, None)

        read.assert_called_once()

    def test_should_read_the_tree_once_for_a_burst_of_edits(self) -> None:
        cache.clear()
        with patch('apps.sandboxes.tasks.read_machine.apply_async') as read:
            for _ in range(3):
                MachineReads().after_edit(self.task)

        read.assert_called_once_with(kwargs={'task_id': str(self.task.pk), 'tree_only': True}, countdown=5)

    def test_should_not_ask_again_for_a_reading_just_taken(self) -> None:
        with patch('apps.sandboxes.tasks.read_machine.delay') as read:
            MachineReads().ask(self.task, timezone.now().isoformat())

        read.assert_not_called()

    def test_should_ask_the_worker_to_read_a_machine_never_read(self) -> None:
        with patch('apps.sandboxes.tasks.read_machine.delay') as read:
            answer = self.client.get(f'/api/tasks/{self.task.pk}/branch/sync/')

        self.assertEqual(answer.status_code, 200)
        self.assertIsNone(answer.json()['state'])
        read.assert_called_once_with(task_id=str(self.task.pk))

    def test_should_queue_a_sync_for_the_owner(self) -> None:
        self.task.assignee_user = self.task.sprint.project.user
        self.task.save(update_fields=['assignee_user'])
        with patch('apps.sandboxes.tasks.sync_branch.delay') as sync:
            answer = self.client.post(f'/api/tasks/{self.task.pk}/branch/sync/')

        self.assertEqual(answer.status_code, 202)
        sync.assert_called_once_with(task_id=str(self.task.pk))


class BranchStateTests(TestCase):
    def test_should_read_the_line_the_sandbox_prints(self) -> None:
        state = BranchState.from_output('abc 2 1 3 0 atl-7\n', 'atl-7')

        self.assertEqual((state.uncommitted, state.ahead, state.behind), (2, 1, 3))
        self.assertTrue(state.on_github and state.fetched and state.on_branch)

    def test_should_say_github_lacks_a_branch_never_pushed(self) -> None:
        state = BranchState.from_output('abc 0 - - 128 atl-7', 'atl-7')

        self.assertFalse(state.on_github)

    def test_should_say_a_tree_on_another_branch_is_not_on_the_tickets(self) -> None:
        self.assertFalse(BranchState.from_output('abc 0 4 9 0 main', 'atl-7').on_branch)

    def test_should_refuse_output_it_does_not_know(self) -> None:
        self.assertIsNone(BranchState.from_output('fatal: not a git repository', 'atl-7'))
