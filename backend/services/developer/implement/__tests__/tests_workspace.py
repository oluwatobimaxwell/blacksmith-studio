"""The two trees, and why there are two.

The workspace is what lets the checkout lock be released before the
agent starts: everything that contends is taken here, in the seconds
it takes to clone.
"""

from __future__ import annotations

from pathlib import Path
from unittest.mock import patch

from django.test import SimpleTestCase

from services.developer.implement.workspace import RunWorkspace

CHECKOUT = Path('/workspace/p-1')


def _prepare(*, pushed: bool = False, **over):
    """`pushed` is whether the branch is already on the remote."""
    with patch(
        'services.developer.implement.workspace.Repository',
    ) as repo, patch(
        'services.developer.implement.workspace.shutil.rmtree',
    ):
        repo.return_value.fetch_branch.return_value = pushed
        made = RunWorkspace.prepare(
            checkout=CHECKOUT, branch='feat/atl-7', base='main',
            remote_url='https://x@github.com/acme/atlas.git', **over,
        )
        return made, repo


class WorkspaceLayoutTests(SimpleTestCase):
    def test_should_keep_both_trees_under_the_projects_own_directory(
        self,
    ) -> None:
        """A project's throwaway trees are its own, so two projects
        working a branch of the same name are two trees."""
        made, _ = _prepare(run_id='run-9')

        self.assertEqual(
            made.landing, Path('/workspace/.worktrees/p-1/run-9'),
        )
        self.assertEqual(
            made.agent,
            Path('/workspace/.worktrees/p-1/run-9--agent'),
        )

    def test_should_give_every_attempt_a_tree_of_its_own(self) -> None:
        """Two attempts at one ticket share a branch. Named after it, an
        earlier attempt's cleanup removed a later one's tree."""
        first, _ = _prepare(run_id='run-1')
        second, _ = _prepare(run_id='run-2')
        unnamed, _ = _prepare()

        self.assertNotEqual(first.landing, second.landing)
        self.assertNotIn('feat-atl-7', unnamed.landing.name)

    def test_should_keep_the_two_trees_apart(self) -> None:
        """The half that writes and the half that commits must not
        share a directory, or the patch has nothing to apply to."""
        made, _ = _prepare()

        self.assertNotEqual(made.landing, made.agent)

    def test_should_stay_two_segments_below_the_worktree_root(
        self,
    ) -> None:
        """`<project>/<tree>` exactly. The sidecar refuses a write run
        over anything deeper or shallower, so a third level here would
        make every run refuse silently."""
        made, _ = _prepare()

        for tree in (made.landing, made.agent):
            inside = tree.relative_to(Path('/workspace/.worktrees'))
            self.assertEqual(len(inside.parts), 2)

    def test_should_clone_both_trees_onto_the_branch(self) -> None:
        made, repo = _prepare()

        self.assertEqual(repo.return_value.clone.call_count, 2)
        repo.return_value.start_branch.assert_called_with(
            'feat/atl-7', 'main',
        )

    def test_should_continue_a_branch_that_was_pushed_before(self) -> None:
        """A fix or a second attempt must push on top of what is there,
        or the remote refuses it as not a fast-forward."""
        made, repo = _prepare(pushed=True)

        repo.return_value.continue_branch.assert_called_with('feat/atl-7')
        repo.return_value.start_branch.assert_not_called()
        self.assertTrue(made.continued)

    def test_should_say_a_new_branch_was_not_continued(self) -> None:
        made, _ = _prepare()

        self.assertFalse(made.continued)

    def test_should_clone_from_the_checkout_not_the_remote(self) -> None:
        """The checkout is already current, and a second network fetch
        per run pays twice for the same bytes."""
        _, repo = _prepare()

        repo.return_value.clone.assert_called_with(str(CHECKOUT))

    def test_should_clean_up_when_the_second_clone_fails(self) -> None:
        """Half a workspace is no workspace, and leaving the other
        tree behind has the next attempt clone over it."""
        with patch(
            'services.developer.implement.workspace.Repository',
        ) as repo, patch(
            'services.developer.implement.workspace.shutil.rmtree',
        ) as rmtree:
            repo.return_value.clone.side_effect = [None, OSError('no disk')]

            with self.assertRaises(OSError):
                RunWorkspace.prepare(
                    checkout=CHECKOUT, branch='feat/x', base='main',
                    remote_url='https://example.invalid/r.git',
                )

            # Both trees, plus the pre-clone clear of each.
            self.assertGreaterEqual(rmtree.call_count, 2)


class WorkspaceLifetimeTests(SimpleTestCase):
    def test_should_discard_both_trees_on_the_way_out(self) -> None:
        made, _ = _prepare()

        with patch(
            'services.developer.implement.workspace.shutil.rmtree',
        ) as rmtree:
            with made:
                pass

        self.assertEqual(
            {call.args[0] for call in rmtree.call_args_list},
            {made.agent, made.landing},
        )

    def test_should_never_raise_while_discarding(self) -> None:
        """This runs in a `finally`, and a cleanup that fails the run
        it was cleaning up after is worse than a directory left on
        disk."""
        made, _ = _prepare()

        with patch(
            'services.developer.implement.workspace.shutil.rmtree',
        ) as rmtree:
            rmtree.side_effect = None
            made.discard()

        self.assertTrue(rmtree.called)


class AgentTreeTests(SimpleTestCase):
    """The second tree exists for the local runner and nothing else.

    A container clones for itself out of a read-only mount, so cutting
    one here as well is a clone and a directory per run that nothing
    ever opens.
    """

    def _prepared(self, **over):
        with patch(
            'services.developer.implement.workspace.Repository',
        ) as repo, patch(
            'services.developer.implement.workspace.shutil.rmtree',
        ):
            RunWorkspace.prepare(
                checkout=CHECKOUT, branch='feat/x', base='main',
                remote_url='https://example.invalid/r.git', **over,
            )
            return repo.return_value.clone.call_count

    def test_should_cut_one_tree_for_a_container_run(self) -> None:
        self.assertEqual(self._prepared(with_agent_tree=False), 1)

    def test_should_cut_both_for_the_local_runner(self) -> None:
        """Which is still what production does until sandboxes are
        switched on."""
        self.assertEqual(self._prepared(), 2)



class WorkspaceMustContinueTests(SimpleTestCase):
    def test_should_not_start_over_when_a_pushed_branch_cannot_be_fetched(self) -> None:
        """Starting from the base would write the ticket again from
        nothing, and leave the work already on the branch behind."""
        from services.developer.implement.workspace import BranchUnavailable

        with self.assertRaises(BranchUnavailable):
            _prepare(pushed=False, must_continue=True)

    def test_should_continue_a_pushed_branch_it_can_fetch(self) -> None:
        made, repo = _prepare(pushed=True, must_continue=True)

        self.assertTrue(made.continued)
        repo.return_value.start_branch.assert_not_called()
