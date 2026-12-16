"""`RunPatch` and `PatchLanding` — the diff, and what becomes of it."""

from __future__ import annotations

from pathlib import Path
from unittest.mock import patch as mock_patch

from django.test import SimpleTestCase

from services.developer.implement.landing import PatchLanding
from services.developer.implement.patch import RunPatch

TWO_FILES = (
    'diff --git a/a.py b/a.py\n--- a/a.py\n+++ b/a.py\n+one\n'
    'diff --git a/b.py b/b.py\n--- /dev/null\n+++ b/b.py\n+two\n'
)


class RunPatchTests(SimpleTestCase):
    def test_should_read_an_absent_diff_as_empty(self) -> None:
        self.assertTrue(RunPatch().is_empty)

    def test_should_read_whitespace_as_empty(self) -> None:
        """`git diff` on a clean tree answers with a newline, not with
        nothing, and a run reported as pushed with an empty branch is
        the worst way to find that out."""
        self.assertTrue(RunPatch('\n  \n').is_empty)

    def test_should_count_the_files_it_touches(self) -> None:
        self.assertEqual(RunPatch(TWO_FILES).files, 2)

    def test_should_count_new_files_too(self) -> None:
        """A teammate's change is mostly new files, and they only
        appear at all because `pending_diff` marks them first."""
        self.assertIn('/dev/null', TWO_FILES)
        self.assertEqual(RunPatch(TWO_FILES).files, 2)

    def test_should_size_itself_in_bytes_not_characters(self) -> None:
        """A ceiling is set in bytes, and the two differ exactly where
        it matters."""
        self.assertEqual(RunPatch('é').size, 2)

    def test_should_describe_itself_for_a_log_line(self) -> None:
        self.assertEqual(str(RunPatch()), 'no change')
        self.assertIn('2 file', str(RunPatch(TWO_FILES)))


class PatchLandingTests(SimpleTestCase):
    def _landing(self) -> PatchLanding:
        return PatchLanding(
            tree=Path('/trees/p-1/feat-x'),
            branch='feat/x',
            remote_url='https://x@github.com/acme/atlas.git',
            author='Tunde',
        )

    def test_should_apply_commit_and_push_in_that_order(self) -> None:
        with mock_patch(
            'services.developer.implement.landing.Repository',
        ) as repo:
            repo.return_value.stage_all.return_value = True
            repo.return_value.commit.return_value = 'deadbee'

            sha = self._landing().land(RunPatch(TWO_FILES), message='ATL-7')

        self.assertEqual(sha, 'deadbee')
        repo.return_value.apply_patch.assert_called_once_with(TWO_FILES)
        repo.return_value.push.assert_called_once()

    def test_should_commit_in_the_teammates_name(self) -> None:
        """A commit signed by the platform hides which teammate wrote
        it."""
        with mock_patch(
            'services.developer.implement.landing.Repository',
        ) as repo:
            repo.return_value.stage_all.return_value = True

            self._landing().land(RunPatch(TWO_FILES), message='ATL-7')

        self.assertEqual(
            repo.return_value.commit.call_args.kwargs['name'], 'Tunde',
        )

    def test_should_push_nothing_when_the_branch_already_has_it_all(
        self,
    ) -> None:
        """A sandbox's patch is everything since it was cloned, so on a
        continued branch it can hold nothing new."""
        with mock_patch(
            'services.developer.implement.landing.Repository',
        ) as repo:
            repo.return_value.stage_all.return_value = False

            self.assertIsNone(self._landing().land(RunPatch(TWO_FILES), message='ATL-7'))
            repo.return_value.push.assert_not_called()
