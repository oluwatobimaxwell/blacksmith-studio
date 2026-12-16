"""`Worktrees` — the tree a review actually reads.

The bug this exists to close is not a crash. A review run against the
project's own checkout reads the base branch, answers confidently
about code the change never touched, and looks exactly like a review
that worked — so these tests are mostly about which path the caller is
handed, and about the cleanup running whatever happens.
"""

from __future__ import annotations

from pathlib import Path
from unittest import mock

from django.test import SimpleTestCase

from services.developer.github.repository import GitError
from services.developer.github.worktree import Worktrees

CHECKOUT = Path('/workspace/p-1')


class WorktreePathTests(SimpleTestCase):
    def test_should_sit_beside_the_checkout_not_inside_it(self) -> None:
        """git refuses a worktree nested in its own working tree, and a
        sibling is one directory for whoever discards the project."""
        self.assertEqual(
            Worktrees(CHECKOUT).path,
            Path('/workspace/.worktrees/p-1/review'),
        )

    def test_should_take_a_checkout_named_as_a_string(self) -> None:
        self.assertEqual(
            Worktrees('/workspace/p-1').path,
            Path('/workspace/.worktrees/p-1/review'),
        )

    def test_should_keep_a_projects_trees_to_itself(self) -> None:
        """Two projects, two directories. Flat, they shared one and
        were told apart by a name prefix, which nothing could reverse
        into "whose is this" without parsing."""
        self.assertEqual(
            Worktrees.root_for(CHECKOUT), Path('/workspace/.worktrees/p-1'),
        )
        self.assertEqual(
            Worktrees.root_for('/workspace/p-2'),
            Path('/workspace/.worktrees/p-2'),
        )

    def test_should_flatten_a_branch_name_into_one_directory(self) -> None:
        """`feat/atl-7` is one tree, not a `feat` holding an `atl-7`."""
        self.assertEqual(
            Worktrees.path_for(CHECKOUT, 'feat/atl-7-signing'),
            Path('/workspace/.worktrees/p-1/feat-atl-7-signing'),
        )

    def test_should_not_collide_between_projects_on_one_branch_name(
        self,
    ) -> None:
        """The same branch worked on two projects at once is two
        trees, and this is the property that guarantees it."""
        self.assertNotEqual(
            Worktrees.path_for(CHECKOUT, 'feat/x'),
            Worktrees.path_for('/workspace/p-2', 'feat/x'),
        )


class WorktreeLifecycleTests(SimpleTestCase):
    def setUp(self) -> None:
        patcher = mock.patch(
            'services.developer.github.worktree.Repository',
        )
        self.repo = patcher.start().return_value
        self.addCleanup(patcher.stop)
        mkdir = mock.patch.object(Path, 'mkdir')
        mkdir.start()
        self.addCleanup(mkdir.stop)

    def test_should_hand_over_a_tree_at_the_ref(self) -> None:
        with Worktrees(CHECKOUT).at('origin/feat/x') as tree:
            self.assertEqual(
                tree, Path('/workspace/.worktrees/p-1/review'),
            )

        self.repo.add_worktree.assert_called_once_with(
            Path('/workspace/.worktrees/p-1/review'), 'origin/feat/x',
        )

    def test_should_take_the_tree_away_afterwards(self) -> None:
        with Worktrees(CHECKOUT).at('origin/feat/x'):
            self.repo.remove_worktree.assert_not_called()

        self.repo.remove_worktree.assert_called_once_with(
            Path('/workspace/.worktrees/p-1/review'),
        )

    def test_should_take_the_tree_away_when_the_body_raises(self) -> None:
        """A tree left behind outlives the run that made it and is the
        next run's problem."""
        with self.assertRaises(RuntimeError):
            with Worktrees(CHECKOUT).at('origin/feat/x'):
                raise RuntimeError('review blew up')

        self.repo.remove_worktree.assert_called_once()

    def test_should_hand_over_nothing_when_git_refuses(self) -> None:
        """An unknown ref, a read-only volume. The caller decides what
        that means — a review says so and reads the base instead."""
        self.repo.add_worktree.side_effect = GitError('no such ref')

        with Worktrees(CHECKOUT).at('origin/nope') as tree:
            self.assertIsNone(tree)

    def test_should_not_try_to_remove_a_tree_it_never_made(self) -> None:
        self.repo.add_worktree.side_effect = GitError('no such ref')

        with Worktrees(CHECKOUT).at('origin/nope'):
            pass

        self.repo.remove_worktree.assert_not_called()


class WorktreeSweepTests(SimpleTestCase):
    def test_should_remove_old_run_trees_and_keep_the_rest(self) -> None:
        import os
        import tempfile
        import time

        from services.developer.github.worktree import REVIEW_TREE, Worktrees

        with tempfile.TemporaryDirectory() as base:
            checkout = Path(base) / 'p-1'
            root = Worktrees.root_for(checkout)
            old, fresh, review = root / 'run-old', root / 'run-new', root / REVIEW_TREE
            for tree in (old, fresh, review):
                tree.mkdir(parents=True)
            long_ago = time.time() - 10 * 60 * 60
            os.utime(old, (long_ago, long_ago))
            os.utime(review, (long_ago, long_ago))

            gone = Worktrees.sweep(checkout, older_than=6 * 60 * 60)

            self.assertEqual(gone, [old])
            self.assertTrue(fresh.exists())
            self.assertTrue(review.exists())
