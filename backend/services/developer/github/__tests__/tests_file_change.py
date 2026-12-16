"""One file's change, read off disk: parsed from `git diff`, and found on
the agent's tree or the ticket's branch."""

from __future__ import annotations

import subprocess
import tempfile
from pathlib import Path

from django.test import SimpleTestCase

from services.developer.github.file_change import FileChange, LocalFileChanges
from services.developer.github.worktree import Worktrees

DIFF = '''diff --git a/api/views.py b/api/views.py
index 1..2 100644
--- a/api/views.py
+++ b/api/views.py
@@ -1,2 +1,3 @@
 a = 1
-b = 2
+b = 3
+c = 4
'''


def git(cwd: Path, *args: str) -> None:
    subprocess.run(
        ['git', '-c', 'user.name=t', '-c', 'user.email=t@t', *args],
        cwd=cwd, check=True, capture_output=True,
    )


class FileChangeTests(SimpleTestCase):
    def test_should_read_a_patch_as_github_gives_it(self) -> None:
        change = FileChange.from_diff('api/views.py', DIFF)

        self.assertEqual((change.status, change.additions, change.deletions), ('modified', 2, 1))
        self.assertTrue(change.patch.startswith('@@ -1,2 +1,3 @@'))

    def test_should_say_a_new_file_was_added(self) -> None:
        diff = 'diff --git a/x b/x\nnew file mode 100644\n--- /dev/null\n+++ b/x\n@@ -0,0 +1 @@\n+x\n'

        self.assertEqual(FileChange.from_diff('x', diff).status, 'added')

    def test_should_count_an_empty_file_created_as_a_change(self) -> None:
        diff = 'diff --git a/x b/x\nnew file mode 100644\nindex 0000000..e69de29\n'

        change = FileChange.from_diff('x', diff)

        self.assertEqual((change.status, change.patch), ('added', ''))

    def test_should_find_nothing_in_an_empty_diff(self) -> None:
        self.assertIsNone(FileChange.from_diff('x', ''))


class LocalFileChangesTests(SimpleTestCase):
    def setUp(self) -> None:
        self.root = Path(tempfile.mkdtemp())
        self.checkout = self.root / 'p-1'
        self.checkout.mkdir()
        git(self.checkout, 'init', '-q', '-b', 'main')
        (self.checkout / 'a.py').write_text('a = 1\n')
        git(self.checkout, 'add', '.')
        git(self.checkout, 'commit', '-q', '-m', 'base')

    def test_should_read_a_change_off_the_branch(self) -> None:
        git(self.checkout, 'checkout', '-q', '-b', 'feat/x')
        (self.checkout / 'a.py').write_text('a = 2\n')
        git(self.checkout, 'commit', '-q', '-am', 'change')
        git(self.checkout, 'checkout', '-q', 'main')

        change = LocalFileChanges(self.checkout).change(branch='feat/x', path='a.py')

        self.assertEqual((change.status, change.additions, change.deletions), ('modified', 1, 1))

    def test_should_read_what_the_agent_is_writing_first(self) -> None:
        tree = Worktrees.path_for(self.checkout, 'feat/x--agent')
        tree.parent.mkdir(parents=True, exist_ok=True)
        git(self.root, 'clone', '-q', str(self.checkout), str(tree))
        (tree / 'new.py').write_text('x = 1\n')

        change = LocalFileChanges(self.checkout).change(branch='feat/x', path='new.py')

        self.assertEqual((change.status, change.additions), ('added', 1))

    def test_should_find_nothing_for_a_file_the_branch_did_not_touch(self) -> None:
        git(self.checkout, 'branch', 'feat/x')

        self.assertIsNone(LocalFileChanges(self.checkout).change(branch='feat/x', path='a.py'))

    def test_should_refuse_a_path_that_climbs_out(self) -> None:
        self.assertIsNone(LocalFileChanges(self.checkout).change(branch='main', path='../etc/passwd'))
        self.assertIsNone(LocalFileChanges(self.checkout).change(branch='main', path='/etc/passwd'))
