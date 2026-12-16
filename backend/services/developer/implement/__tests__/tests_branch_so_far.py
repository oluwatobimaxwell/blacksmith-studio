"""What a branch already holds, as the agent picking it up is told it."""

from __future__ import annotations

import subprocess
import tempfile
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import MagicMock

from django.test import SimpleTestCase

from services.developer.github.repository import Repository
from services.developer.implement.branch_so_far import BranchSoFar
from services.developer.implement.diff_digest import DiffDigest
from services.developer.implement.implementer import Implementer


def git(cwd: Path, *args: str) -> None:
    subprocess.run(['git', '-c', 'user.name=t', '-c', 'user.email=t@t', *args], cwd=cwd, check=True, capture_output=True)


class BranchSoFarTests(SimpleTestCase):
    def setUp(self) -> None:
        self.tree = Path(tempfile.mkdtemp())
        git(self.tree, 'init', '-q', '-b', 'main')
        (self.tree / 'a.py').write_text('a\n')
        git(self.tree, 'add', '.')
        git(self.tree, 'commit', '-q', '-m', 'base')
        git(self.tree, 'checkout', '-q', '-b', 'feat/x')

    def test_should_hand_over_the_commits_and_the_diff_already_on_the_branch(self) -> None:
        (self.tree / 'b.py').write_text('print("b")\n')
        git(self.tree, 'add', '.')
        git(self.tree, 'commit', '-q', '-m', 'ATL-7: first pass')

        note = BranchSoFar.note(Repository(self.tree), 'main')

        self.assertIn('## Where the branch stands', note)
        self.assertIn('- ATL-7: first pass', note)
        self.assertIn('```diff', note)
        self.assertIn('+print("b")', note)
        self.assertIn('Do not start over', note)

    def test_should_name_a_file_too_large_to_show_rather_than_show_it(self) -> None:
        (self.tree / 'b.py').write_text('print("b")\n')
        (self.tree / 'package-lock.json').write_text(''.join(f'line {n}\n' for n in range(600)))
        git(self.tree, 'add', '.')
        git(self.tree, 'commit', '-q', '-m', 'ATL-7: first pass')

        note = BranchSoFar.note(Repository(self.tree), 'main')

        self.assertIn('+print("b")', note)
        self.assertNotIn('+line 599', note)
        self.assertIn('`package-lock.json` (', note)

    def test_should_say_nothing_about_a_branch_with_nothing_on_it(self) -> None:
        self.assertEqual(BranchSoFar.note(Repository(self.tree), 'main'), '')


class DiffDigestTests(SimpleTestCase):
    @staticmethod
    def _file(path: str, lines: int) -> str:
        body = ''.join(f'+line {n}\n' for n in range(lines - 4))
        return f'diff --git a/{path} b/{path}\n--- a/{path}\n+++ b/{path}\n@@ -0,0 +1 @@\n{body}'

    def test_should_show_a_small_diff_whole(self) -> None:
        patch = self._file('a.py', 10) + self._file('b.py', 10)

        digest = DiffDigest.of(patch)

        self.assertEqual((digest.shown, digest.left_out), (patch, ()))

    def test_should_leave_out_what_does_not_fit_but_keep_what_follows_and_fits(self) -> None:
        patch = self._file('a.py', 1000) + self._file('b.py', 450) + self._file('c.py', 300) + self._file('d.py', 300)
        # a.py and b.py are each over one file's share; c.py and d.py fit.

        digest = DiffDigest.of(patch)

        self.assertEqual([path for path, _ in digest.left_out], ['a.py', 'b.py'])
        self.assertIn('diff --git a/c.py', digest.shown)
        self.assertIn('diff --git a/d.py', digest.shown)

    def test_should_stop_at_the_whole_budget(self) -> None:
        patch = ''.join(self._file(f'f{n}.py', 300) for n in range(6))

        digest = DiffDigest.of(patch)

        self.assertEqual([path for path, _ in digest.left_out], ['f5.py'])

    def test_should_fall_back_to_the_file_names_without_a_diff(self) -> None:
        note = BranchSoFar.render(['ATL-7: first pass'], ['b.py'], DiffDigest())

        self.assertIn('- `b.py`', note)
        self.assertNotIn('```diff', note)


class ImplementerPromptTests(SimpleTestCase):
    def _implementer(self, *, prompt=None):
        task = SimpleNamespace(title='Add reviews', description='Do it.', code='ATL-7')
        return Implementer(task=task, workspace=MagicMock(), runner=MagicMock(pushes=False), author='Tunde', prompt=prompt)

    def test_should_tell_an_agent_continuing_a_branch_what_is_on_it(self) -> None:
        workspace = SimpleNamespace(continued=True, landing=Path('/nowhere'), base='main')
        with self.subTest('implement'):
            from unittest.mock import patch

            with patch.object(BranchSoFar, 'note', return_value='## Where the branch stands'):
                prompt = self._implementer()._prompt_for(workspace)
            self.assertIn('## Where the branch stands', prompt)
            self.assertIn('Add reviews', prompt)

    def test_should_leave_a_first_run_alone(self) -> None:
        workspace = SimpleNamespace(continued=False, landing=Path('/nowhere'), base='main')

        self.assertNotIn('Where the branch stands', self._implementer()._prompt_for(workspace))
