"""`Implementation` — how a run starts, and every way it can refuse to."""

from __future__ import annotations

from types import SimpleNamespace
from unittest.mock import MagicMock, patch

from django.test import SimpleTestCase

from services.developer.github.manager import RepoUnavailable
from services.developer.github.repository import GitError
from services.developer.implement import ImplementPass, RunTarget
from services.developer.implement.prompt import branch_name_for
from services.developer.work.done_events import BUSY
from services.developer.work.implementation import STALE_TREE_SECONDS, Implementation
from services.developer.work.__tests__.work_double import CHECKOUT, FakeCheckout, affordable_spend, work_double

MODULE = 'services.developer.work.implementation'


def _task(branch: str = ''):
    return SimpleNamespace(github_branch=branch, code='ATL-7', title='Save drafts')


class RefusalTests(SimpleTestCase):
    """A run nobody can start still has somebody waiting on it, so each
    refusal is a `done` event rather than an exception."""

    def _done(self, **work) -> ImplementPass:
        implementation = Implementation(work_double(spend=lambda kind: affordable_spend(), **work))
        with patch(f'{MODULE}.Worktrees'), patch(f'{MODULE}.Repository'), \
                patch(f'{MODULE}.RunWorkspace') as workspace, patch(f'{MODULE}.Implementer') as implementer:
            self.workspace = workspace
            events = list(implementation.watch(_task()))
        implementer.assert_not_called()
        return events[-1]['outcome']

    def test_should_refuse_when_there_is_no_credit(self) -> None:
        spend = MagicMock()
        spend.afford.return_value = False

        events = list(Implementation(work_double(spend=lambda kind: spend)).watch(_task()))

        self.assertEqual(events[-1]['outcome'].reason, ImplementPass.NO_CREDIT)

    def test_should_ask_to_come_back_over_a_held_checkout(self) -> None:
        outcome = self._done(checkout=FakeCheckout(won=False))

        self.assertEqual((outcome.reason, outcome.message), (ImplementPass.BUSY, BUSY))

    def test_should_say_why_there_is_no_repository(self) -> None:
        outcome = self._done(checkout=FakeCheckout(ready_raises=RepoUnavailable('No repo.')))

        self.assertEqual((outcome.reason, outcome.message), (ImplementPass.NO_REPO, 'No repo.'))

    def test_should_not_show_git_output_to_the_reader(self) -> None:
        outcome = self._done(checkout=FakeCheckout(ready_raises=GitError('fatal: https://x@github.com')))

        self.assertNotIn('github.com', outcome.message)


class WorkspaceTests(SimpleTestCase):
    def test_should_prepare_a_workspace_from_the_checkout_under_the_lock(self) -> None:
        checkout = FakeCheckout()
        implementation = Implementation(work_double(checkout=checkout, spend=lambda kind: affordable_spend()))
        with patch(f'{MODULE}.Worktrees') as worktrees, patch(f'{MODULE}.Repository') as repo, \
                patch(f'{MODULE}.RunWorkspace') as workspace, patch(f'{MODULE}.Implementer') as implementer:
            repo.return_value.head_branch.return_value = 'main'
            workspace.prepare.side_effect = lambda **kwargs: checkout.held.append('prepare') or MagicMock()
            implementer.return_value.watch.return_value = iter([{'kind': 'done'}])
            list(implementation.watch(_task('feat/atl-7'), run_id='r-1', pushed_before=True))

        worktrees.sweep.assert_called_once_with(CHECKOUT, older_than=STALE_TREE_SECONDS)
        self.assertEqual(checkout.held, ['in', 'prepare', 'out'])
        kwargs = workspace.prepare.call_args.kwargs
        self.assertEqual((kwargs['branch'], kwargs['base'], kwargs['run_id']), ('feat/atl-7', 'main', 'r-1'))
        self.assertTrue(kwargs['must_continue'])

    def test_should_not_insist_on_a_branch_that_was_only_linked(self) -> None:
        # A branch named on the ticket but never pushed to by its runs may not
        # be on GitHub at all; the first push creates it.
        implementation = Implementation(work_double(spend=lambda kind: affordable_spend()))
        with patch(f'{MODULE}.Implementer') as implementer:
            implementer.return_value.watch.return_value = iter([{'kind': 'done'}])
            list(implementation.watch(_task('feat/atl-7'), runner=MagicMock(pushes=True)))

        target = implementer.call_args.kwargs['workspace']
        self.assertEqual((target.branch, target.must_continue), ('feat/atl-7', False))

    def test_should_aim_a_pushing_runner_without_touching_the_checkout(self) -> None:
        checkout = FakeCheckout()
        runner = MagicMock(pushes=True)
        implementation = Implementation(work_double(checkout=checkout, spend=lambda kind: affordable_spend()))
        with patch(f'{MODULE}.Implementer') as implementer:
            implementer.return_value.watch.return_value = iter([{'kind': 'done'}])
            list(implementation.watch(_task(), runner=runner))

        target = implementer.call_args.kwargs['workspace']
        self.assertIsInstance(target, RunTarget)
        self.assertEqual(target.branch, branch_name_for(code='ATL-7', title='Save drafts'))
        self.assertFalse(target.must_continue)
        self.assertIs(implementer.call_args.kwargs['runner'], runner)
        self.assertEqual(checkout.held, [])

    def test_should_not_aim_at_a_project_with_no_repository(self) -> None:
        implementation = Implementation(work_double(repo='', spend=lambda kind: affordable_spend()))

        events = list(implementation.watch(_task(), runner=MagicMock(pushes=True)))

        self.assertEqual(events[-1]['outcome'].reason, ImplementPass.NO_REPO)
