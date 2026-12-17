"""The agent in a container, as an `AgentRunner`.

What is under test is the order of a run and what the container is
asked to do — not the container, which has its own tests.
"""

from __future__ import annotations

from types import SimpleNamespace
from unittest.mock import MagicMock, patch

from django.test import TestCase

from services.developer.container import ContainerError
from services.developer.github.repository import GitError
from services.developer.implement import BranchUnavailable, RunTarget, SessionUnresponsive
from services.developer.sessions import AgentSession

from apps.sandboxes.enums import OperationKind
from apps.sandboxes.models import Sandbox, SandboxOperation
from apps.sandboxes.services import SandboxRunner
from apps.sandboxes.__tests__._factories import FakeBox, seed_task

GATE_URL = 'http://backend:8000/git-gate/tok/acme/atlas.git'


class _Box(FakeBox):
    """A sandbox that records what it was asked to do."""

    def __init__(
        self, *, sha: str = 'deadbee', on_remote: bool = False, moves: bool = False,
        on_github: bool | None = None, kept_copy: bool = False,
    ) -> None:
        super().__init__()
        self._on_github = on_github
        self._kept_copy = kept_copy
        self.agent = MagicMock()
        self.agent.watch.return_value = iter(
            [{'kind': 'tool', 'name': 'Edit'},
             {'kind': 'done', 'ok': True, 'text': 'Added the endpoint.'}],
        )
        self.cwd = '/workspace/.worktrees/job/tree'
        self.remote = ''
        self.committed: tuple | None = None
        self.pushed: str | None = None
        self.continued: str | None = None
        self._sha = sha
        self._on_remote = on_remote
        self._moves = moves
        self.conflicts: list[str] = []
        self.left: list[str] = []

    def use_remote(self, url):
        self.remote = url

    def fetch_branch(self, branch):
        return self._on_remote

    def continue_branch(self, branch):
        self.continued = branch
        return self._moves

    def branch_on_github(self, branch):
        return self._on_github

    def knows_branch(self, branch):
        return self._kept_copy

    def commits_since(self, base):
        return ['ATL-7: the first pass'] if self._on_remote else []

    def files_since(self, base):
        return ['api/views.py'] if self._on_remote else []

    def patch_since(self, base):
        return 'diff --git a/api/views.py b/api/views.py\n+def reviews(): ...\n' if self._on_remote else ''

    def commit_work(self, message, *, author, email):
        self.committed = (message, author, email)
        if self._sha:
            self.head = self._sha
        return self._sha

    def push(self, branch):
        self.pushed = branch
        self.remote_heads[branch] = self.head

    def merge_in(self, branch, *, author, email):
        self.merged_in = branch
        self.head = 'mergesha'
        return list(self.conflicts)

    def unresolved(self, paths):
        return [path for path in paths if path in self.left]


class _Grants:
    def __init__(self) -> None:
        self.opened: list[str] = []
        self.revoked = 0

    def open(self, *, sandbox, branch, actor=None):
        self.opened.append(branch)
        return SimpleNamespace(grant=object(), url=GATE_URL, agent_tools_url='http://backend:8000/git-gate/t/agent')

    def revoke(self, grant):
        self.revoked += 1


class _Run(TestCase):
    def setUp(self) -> None:
        self.task = seed_task()
        self.box = _Box()
        self.grants = _Grants()

    def drive(self, *, must_continue: bool = False, **over):
        """Run the generator to completion.

        The mocks are recorded before driving rather than after, so an
        assertion about the `finally` still holds when the body
        raises — which is the one case that most needs checking.
        """
        runner = SandboxRunner(
            subject=self.task, author='Tunde', message='ATL-7: do it', grants=self.grants, **over,
        )
        with patch(
            'apps.sandboxes.services.sandbox_service.SandboxService.acquire',
        ) as acquire, patch(
            'apps.sandboxes.services.sandbox_service.SandboxService.release',
        ) as release:
            self.acquired = acquire
            self.released = release
            operation = SandboxOperation(kind=OperationKind.IMPLEMENT)
            operation.sandbox = Sandbox(base_sha='basesha')
            acquire.return_value = (operation, self.box)
            generator = runner.watch(
                prompt='do the thing', target=RunTarget(branch='feat/atl-7', must_continue=must_continue),
            )
            seen = []
            try:
                while True:
                    seen.append(next(generator))
            except StopIteration as stop:
                return seen, stop.value


class SandboxRunnerTests(_Run):
    def test_should_ask_for_an_agent_that_can_write(self) -> None:
        self.drive()

        self.assertIs(self.box.agent.watch.call_args.kwargs['write'], True)

    def test_should_give_the_agent_its_ci_report_address_from_the_grant(self) -> None:
        self.drive()

        self.assertEqual(
            self.box.agent.watch.call_args.kwargs['agent_tools_url'], 'http://backend:8000/git-gate/t/agent',
        )

    def test_should_work_at_the_containers_own_tree(self) -> None:
        self.drive()

        self.assertEqual(self.box.agent.watch.call_args.kwargs['cwd'], self.box.cwd)

    def test_should_lease_it_as_an_implementation(self) -> None:
        """Which is what keeps the container for the review that
        follows, rather than ending the session here."""
        self.drive()

        self.assertEqual(self.acquired.call_args.kwargs['kind'], OperationKind.IMPLEMENT)

    def test_should_pass_the_agents_steps_through_but_not_its_done(self) -> None:
        seen, _ = self.drive()

        self.assertEqual(seen, [{'kind': 'tool', 'name': 'Edit'}])

    def test_should_keep_what_the_agent_said(self) -> None:
        _, handoff = self.drive()

        self.assertEqual(handoff.summary, 'Added the endpoint.')


class GatePushTests(_Run):
    def test_should_reach_github_only_through_a_grant_for_its_branch(self) -> None:
        self.drive()

        self.assertEqual(self.grants.opened, ['feat/atl-7'])
        self.assertEqual(self.box.remote, GATE_URL)

    def test_should_commit_in_the_teammates_name_and_push_the_branch(self) -> None:
        _, handoff = self.drive()

        self.assertEqual(self.box.committed, ('ATL-7: do it', 'Tunde', 'teammates@theblacksmith.studio'))
        self.assertEqual(self.box.pushed, 'feat/atl-7')
        self.assertEqual(handoff.pushed_sha, 'deadbee')
        self.assertFalse(handoff.wrote_nothing)

    def test_should_push_nothing_when_the_agent_changed_nothing(self) -> None:
        self.box = _Box(sha='')

        _, handoff = self.drive()

        self.assertIsNone(self.box.pushed)
        self.assertTrue(handoff.wrote_nothing)

    def test_should_fail_in_words_when_the_work_cannot_be_committed(self) -> None:
        """Not as a run that changed nothing: the work is still there."""
        self.box.commit_work = MagicMock(side_effect=ContainerError('git commit failed in bsx-1: hook said no'))

        with self.assertRaises(GitError) as raised:
            self.drive()

        self.assertIsNone(self.box.pushed)
        self.assertNotIn('hook', str(raised.exception))

    def test_should_push_what_the_agent_committed_itself(self) -> None:
        """A sandboxed agent commits as it goes, which leaves nothing for
        the run to commit, and that is not the same as changing nothing."""
        self.box = _Box(sha='')

        def committing():
            self.box.head = 'agentsha'
            yield {'kind': 'done', 'ok': True, 'text': 'Committed the endpoint.'}

        self.box.agent.watch.return_value = committing()

        _, handoff = self.drive()

        self.assertEqual(self.box.pushed, 'feat/atl-7')
        self.assertEqual(handoff.pushed_sha, 'agentsha')

    def test_should_follow_an_edit_with_the_file_it_left(self) -> None:
        """Read back from the sandbox, so the step shows it before anything is pushed."""
        from services.developer.github.file_change import FileChange

        self.box.change_since = MagicMock(return_value=FileChange(
            path='api/views.py', status='modified', additions=1, deletions=0, patch='@@ -1 +1,2 @@',
        ))
        self.box.agent.watch.return_value = iter([
            {'kind': 'tool', 'id': 'toolu_1', 'name': 'Edit', 'path': '/workspace/.worktrees/job/tree/api/views.py'},
            {'kind': 'tool_result', 'id': 'toolu_1', 'failed': False},
            {'kind': 'done', 'ok': True, 'text': 'Edited.'},
        ])

        seen, _ = self.drive()

        self.assertEqual([event['kind'] for event in seen], ['tool', 'tool_result', 'file_change'])
        self.box.change_since.assert_called_once_with('basesha', 'api/views.py')

    def test_should_undo_a_merge_an_earlier_run_left_in_conflict(self) -> None:
        """A kept container may hold one; its markers must not be committed."""
        self.drive()

        self.assertTrue(self.box.abandoned_merge)

    def test_should_put_the_tree_on_the_tickets_branch_and_say_which(self) -> None:
        """So the agent's own `git push origin HEAD` has a branch to push."""
        self.drive()

        self.assertEqual(self.box.working_on, 'feat/atl-7')
        self.assertIn('`feat/atl-7`', self.box.agent.watch.call_args.kwargs['prompt'])

    def test_should_sign_the_agents_own_commits_as_the_teammate(self) -> None:
        self.drive()

        self.assertEqual(self.box.signed, ('Tunde', 'teammates@theblacksmith.studio'))

    def test_should_say_what_github_refused(self) -> None:
        self.box.push = MagicMock(side_effect=ContainerError(
            'git push failed in bsx-1: remote: main is kept from this run\n'
            "error: failed to push some refs to 'http://backend:8000/git-gate/s3cr3tgrant0123456789/acme/atlas.git'",
        ))

        with self.assertRaises(GitError) as raised:
            self.drive()

        self.assertIn('main is kept from this run', str(raised.exception))
        self.assertNotIn('git-gate', str(raised.exception))

    def test_should_end_the_grant_and_the_lease_even_when_the_agent_blows_up(self) -> None:
        """A grant outliving its run is a way in nobody is watching; a
        leaked lease makes a sandbox busy forever."""
        self.box.commit_work = MagicMock(side_effect=RuntimeError('boom'))

        with self.assertRaises(RuntimeError):
            self.drive()

        self.assertEqual(self.grants.revoked, 1)
        self.released.assert_called_once()


class ContinuingTests(_Run):
    def test_should_pick_the_ticket_up_where_its_branch_left_it(self) -> None:
        self.box = _Box(on_remote=True, moves=True)
        said: list[str] = []

        self.drive(on_progress=said.append)

        self.assertEqual(self.box.continued, 'feat/atl-7')
        self.assertIn('Continuing feat/atl-7', said)

    def test_should_tell_the_agent_what_the_branch_already_holds(self) -> None:
        self.box = _Box(on_remote=True)

        self.drive()

        prompt = self.box.agent.watch.call_args.kwargs['prompt']
        self.assertIn('Where the branch stands', prompt)
        self.assertIn('ATL-7: the first pass', prompt)
        self.assertIn('+def reviews(): ...', prompt)

    def test_should_start_fresh_on_a_ticket_never_pushed(self) -> None:
        self.drive()

        self.assertIsNone(self.box.continued)
        self.assertEqual(
            self.box.agent.watch.call_args.kwargs['prompt'], "do the thing\n\nYou are on the ticket's branch, `feat/atl-7`.",
        )

    def test_should_not_start_over_when_pushed_work_cannot_be_fetched(self) -> None:
        with self.assertRaises(BranchUnavailable):
            self.drive(must_continue=True)

        self.box.agent.watch.assert_not_called()
        self.assertEqual(self.grants.revoked, 1)

    def test_should_not_start_over_while_github_says_the_branch_is_there(self) -> None:
        self.box = _Box(on_github=True, kept_copy=True)

        with self.assertRaises(BranchUnavailable):
            self.drive(must_continue=True)

    def test_should_carry_on_from_its_own_copy_of_a_branch_deleted_on_github(self) -> None:
        self.box = _Box(on_github=False, kept_copy=True)
        self.box.commits_since = lambda base: ['ATL-7: the first pass']
        said: list[str] = []

        self.drive(must_continue=True, on_progress=said.append)

        self.assertEqual(self.box.continued, 'feat/atl-7')
        self.assertIn('feat/atl-7 was deleted on GitHub. Carrying on from the copy on this machine', said)
        self.assertEqual(self.box.pushed, 'feat/atl-7')

    def test_should_carry_on_from_the_work_the_tree_still_holds_on_its_own_branch(self) -> None:
        self.box = _Box(on_github=False)
        self.box.commits_since = lambda base: ['ATL-7: the first pass']
        said: list[str] = []

        self.drive(must_continue=True, on_progress=said.append)

        self.assertIsNone(self.box.continued)
        self.assertIn('feat/atl-7 was deleted on GitHub. Carrying on from the copy on this machine', said)
        self.assertIn('ATL-7: the first pass', self.box.agent.watch.call_args.kwargs['prompt'])

    def test_should_start_again_and_say_so_when_a_deleted_branch_has_no_copy(self) -> None:
        self.box = _Box(on_github=False)
        said: list[str] = []

        self.drive(must_continue=True, on_progress=said.append)

        self.assertIsNone(self.box.continued)
        self.assertIn('feat/atl-7 was deleted on GitHub. Starting again from the default branch', said)
        self.assertIn('was deleted on GitHub', self.box.agent.watch.call_args.kwargs['prompt'])


class ProgressTests(_Run):
    def test_should_pass_progress_through_to_the_sandbox(self) -> None:
        said: list[str] = []
        listener = said.append

        self.drive(on_progress=listener)

        self.assertIs(self.acquired.call_args.kwargs['on_progress'], listener)


class SaveProgressTests(_Run):
    """A run cut short puts what it wrote on the branch, for the next session."""

    def test_should_push_unfinished_work_when_the_agent_fails(self) -> None:
        def cut():
            yield {'kind': 'tool', 'name': 'Edit'}
            raise ConnectionError('the container went away')

        self.box.agent.watch.return_value = cut()

        with self.assertRaises(ConnectionError):
            self.drive()

        self.assertIn('work in progress', self.box.committed[0])
        self.assertEqual(self.box.pushed, 'feat/atl-7')

    def test_should_save_the_work_and_say_so_when_the_sandbox_stops_responding(self) -> None:
        self.box.agent.watch.return_value = iter([{'kind': 'tool', 'name': 'Edit'}, {'kind': 'unresponsive'}])

        with self.assertRaises(SessionUnresponsive):
            self.drive()

        self.assertIn('work in progress', self.box.committed[0])
        self.assertEqual(self.box.pushed, 'feat/atl-7')

    def test_should_not_let_a_failed_save_hide_why_the_run_stopped(self) -> None:
        def cut():
            yield {'kind': 'tool', 'name': 'Edit'}
            raise ConnectionError('the container went away')

        self.box.agent.watch.return_value = cut()
        self.box.push = MagicMock(side_effect=ContainerError('gone'))

        with self.assertRaises(ConnectionError):
            self.drive()



class SessionTests(_Run):
    def test_should_ask_the_agent_to_carry_on_the_session_it_was_given(self) -> None:
        session = AgentSession(id='0b1c2d3e-0000-4000-8000-000000000000')
        self.drive(session=session)

        self.assertEqual(self.box.agent.watch.call_args.kwargs['session'], session)


class MergeInTests(_Run):
    """A run that brings the branch up to date merges its base in before the agent starts."""

    def test_should_merge_the_base_first_and_name_what_is_in_conflict(self) -> None:
        self.box.conflicts = ['api/views.py']

        self.drive(merge_in='main')

        self.assertEqual(self.box.merged_in, 'main')
        prompt = self.box.agent.watch.call_args.kwargs['prompt']
        self.assertIn('- `api/views.py`', prompt)
        self.assertEqual(self.box.pushed, 'feat/atl-7')

    def test_should_push_nothing_while_a_conflict_is_left(self) -> None:
        self.box.conflicts = ['api/views.py']
        self.box.left = ['api/views.py']

        with self.assertRaises(GitError) as raised:
            self.drive(merge_in='main')

        self.assertIn('api/views.py', str(raised.exception))
        self.assertIsNone(self.box.pushed)

    def test_should_push_a_clean_merge_even_when_the_agent_changes_nothing(self) -> None:
        self.box = _Box(sha='')

        _, handoff = self.drive(merge_in='main')

        self.assertEqual((self.box.pushed, handoff.pushed_sha), ('feat/atl-7', 'mergesha'))

    def test_should_not_merge_anything_on_an_ordinary_run(self) -> None:
        self.drive()

        self.assertFalse(hasattr(self.box, 'merged_in'))


class PersistentSessionTests(_Run):
    """A chat session: each reply's change pushed as the reply ends."""

    def _replies(self, *events):
        self.box.agent.watch.return_value = iter([*events, {'kind': 'done', 'ok': True, 'text': 'Bye.'}])
        return self.drive(persistent=True)

    def test_should_open_the_session_to_stay(self) -> None:
        self._replies()

        self.assertIs(self.box.agent.watch.call_args.kwargs['persistent'], True)

    def test_should_push_what_a_reply_changed_when_it_ends(self) -> None:
        seen, _ = self._replies({'kind': 'working'}, {'kind': 'tool', 'name': 'Edit'}, {'kind': 'reply_end', 'usage': []})

        self.assertEqual(self.box.pushed, 'feat/atl-7')
        self.assertIn({'kind': 'pushed', 'branch': 'feat/atl-7', 'commit_sha': 'deadbee'}, seen)

    def test_should_not_push_again_on_the_way_out_what_the_last_reply_pushed(self) -> None:
        pushes: list[str] = []
        push = self.box.push
        self.box.push = lambda branch: (pushes.append(branch), push(branch))

        self._replies({'kind': 'working'}, {'kind': 'tool', 'name': 'Edit'}, {'kind': 'reply_end', 'usage': []})

        self.assertEqual(pushes, ['feat/atl-7'])

    def test_should_push_nothing_after_a_reply_that_changed_nothing(self) -> None:
        self.box = _Box(sha='')

        seen, _ = self._replies({'kind': 'working'}, {'kind': 'reply_end', 'usage': []})

        self.assertIsNone(self.box.pushed)
        self.assertNotIn('pushed', [event['kind'] for event in seen])

    def test_should_say_where_the_session_is_as_phases(self) -> None:
        seen, _ = self._replies({'kind': 'working'}, {'kind': 'ready'})

        phases = [event['name'] for event in seen if event['kind'] == 'phase']
        self.assertEqual(phases, ['writing', 'ready'])

    def test_should_say_a_refused_push_and_carry_on_with_the_session(self) -> None:
        def refuse(branch):
            raise ContainerError('remote: protected branch')

        self.box.push = refuse
        self.box.agent.watch.return_value = iter([
            {'kind': 'working'}, {'kind': 'reply_end', 'usage': []}, {'kind': 'ready'},
            {'kind': 'done', 'ok': True, 'text': 'Bye.'},
        ])
        lines: list[str] = []

        # The session's own ending tries the push again, and that refusal ends the run.
        with self.assertRaises(GitError):
            self.drive(persistent=True, on_progress=lines.append)

        self.assertTrue(any('refused' in line for line in lines))
