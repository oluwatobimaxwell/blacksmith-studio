"""The studio's files and Changes, read from the ticket's sandbox while one is running."""

from __future__ import annotations

from pathlib import Path
from unittest.mock import patch

from django.core.cache import cache
from django.test import SimpleTestCase, TestCase
from rest_framework.test import APIClient

from services.developer.container import TreeSnapshot
from services.developer.container.patch_files import PatchFiles

from apps.projects.services.codebase_file_service import CodebaseReadError

from apps.sandboxes.enums import SandboxState
from apps.sandboxes.models import Sandbox
from apps.sandboxes.services import SandboxCode, SandboxService
from apps.sandboxes.__tests__._factories import seed_task

PATCH = '''diff --git a/src/a.py b/src/a.py
index 1..2 100644
--- a/src/a.py
+++ b/src/a.py
@@ -1,2 +1,2 @@
 one
-two
+TWO
diff --git a/old.py b/new.py
similarity index 90%
rename from old.py
rename to new.py
@@ -1 +1 @@
-x
+y
diff --git a/logo.png b/logo.png
index 3..4 100644
Binary files a/logo.png and b/logo.png differ
diff --git a/gone.txt b/gone.txt
deleted file mode 100644
--- a/gone.txt
+++ /dev/null
@@ -1 +0,0 @@
-bye
diff --git a/notes.md b/notes.md
new file mode 100644
--- /dev/null
+++ b/notes.md
@@ -0,0 +1 @@
+hi
'''

OUTPUT = '''::bsx:head abc
::bsx:base def
::bsx:files
4\tnotes.md
9\tsrc/a.py
120\tsrc/lib/b.py
::bsx:shas
s1\tsrc/a.py
s2\tnotes.md
::bsx:local
notes.md\taGkK
gone.txt\t-
big.bin\t+
::bsx:patch
''' + PATCH


class PatchFilesTests(SimpleTestCase):
    def test_should_cut_a_diff_into_its_files_as_github_gives_them(self) -> None:
        files = {one['path']: one for one in PatchFiles.split(PATCH, {'src/a.py': 's1'})}

        self.assertEqual(
            {path: one['status'] for path, one in files.items()},
            {'src/a.py': 'modified', 'new.py': 'renamed', 'logo.png': 'modified', 'gone.txt': 'removed', 'notes.md': 'added'},
        )
        self.assertEqual((files['src/a.py']['additions'], files['src/a.py']['deletions'], files['src/a.py']['sha']), (1, 1, 's1'))
        self.assertTrue(files['src/a.py']['patch'].startswith('@@ -1,2 +1,2 @@'))
        self.assertIsNone(files['logo.png']['patch'])


class TreeSnapshotTests(SimpleTestCase):
    def test_should_read_what_the_sandbox_prints(self) -> None:
        snapshot = TreeSnapshot.from_output(OUTPUT)

        self.assertEqual(snapshot.head, 'abc')
        self.assertEqual(snapshot.files, [['notes.md', 4], ['src/a.py', 9], ['src/lib/b.py', 120]])
        self.assertEqual(snapshot.local, {'notes.md': b'hi\n', 'gone.txt': None, 'big.bin': None})
        self.assertEqual(snapshot.gone, {'gone.txt'})
        self.assertEqual(next(one for one in snapshot.changes if one['path'] == 'notes.md')['sha'], 's2')

    def test_should_refuse_output_it_does_not_know(self) -> None:
        self.assertIsNone(TreeSnapshot.from_output('fatal: not a git repository'))


class FakeTree:
    def tree_snapshot(self, *, largest: int) -> TreeSnapshot:
        return TreeSnapshot.from_output(OUTPUT)


class SandboxCodeTests(TestCase):
    def setUp(self) -> None:
        self.task = seed_task()
        self.machine = Sandbox.objects.create(
            project=self.task.sprint.project, task=self.task, state=SandboxState.READY,
            container_id='c1', endpoint='http://bsx:8766',
        )
        cache.clear()
        self.code = SandboxCode()
        for each in (
            patch.object(SandboxService, 'attach', return_value=FakeTree()),
            patch('apps.realtime_v2.RealtimeBus.task_live'),
            # A page finding the tree just read asks for nothing; one finding none is not under test here.
            patch('apps.sandboxes.services.machine_reads.MachineReads.ask'),
        ):
            each.start()
            self.addCleanup(each.stop)

    def _names(self, listing) -> list[tuple[str, str]]:
        return [(entry.name, entry.type) for entry in listing.entries]

    def test_should_leave_everything_to_github_until_the_tree_is_read(self) -> None:
        self.assertIsNone(self.code.entries(self.task, ()))
        self.assertIsNone(self.code.changes(self.task))

    def test_should_list_a_folder_as_the_sandbox_has_it(self) -> None:
        self.code.read(self.task)

        self.assertEqual(self._names(self.code.entries(self.task, ())), [('src', 'dir'), ('notes.md', 'file')])
        self.assertEqual(self._names(self.code.entries(self.task, ('src',))), [('lib', 'dir'), ('a.py', 'file')])
        with self.assertRaises(CodebaseReadError):
            self.code.entries(self.task, ('nowhere',))

    def test_should_show_a_file_github_lacks_and_leave_the_rest_to_github(self) -> None:
        self.code.read(self.task)

        self.assertEqual(self.code.file(self.task, ('notes.md',)).content, 'hi\n')
        self.assertIsNone(self.code.file(self.task, ('src', 'a.py')))
        with self.assertRaisesMessage(CodebaseReadError, 'nothing at that path'):
            self.code.file(self.task, ('gone.txt',))
        with self.assertRaisesMessage(CodebaseReadError, 'too big'):
            self.code.file(self.task, ('big.bin',))

    def test_should_answer_the_change_uncommitted_work_included(self) -> None:
        self.code.read(self.task)

        self.assertIn('notes.md', [one['path'] for one in self.code.changes(self.task)])

    def test_should_say_nothing_once_the_sandbox_is_gone(self) -> None:
        self.code.read(self.task)
        self.machine.state = SandboxState.FINISHED
        self.machine.save(update_fields=['state'])

        self.assertIsNone(self.code.entries(self.task, ()))


    def test_should_bring_only_the_saved_file_up_to_date(self) -> None:
        self.code.read(self.task)
        saved_patch = 'diff --git a/src/lib/b.py b/src/lib/b.py\n--- a/src/lib/b.py\n+++ b/src/lib/b.py\n@@ -1 +1 @@\n-old\n+new\n'
        box = type('Box', (), {'file_patch': lambda _self, base, path: ('s9', saved_patch)})()

        with patch.object(SandboxCode, 'read') as read_whole:
            self.code.saved(self.task, box, 'src/lib/b.py', b'new\n')

        read_whole.assert_not_called()
        self.assertEqual(self.code.file(self.task, ('src', 'lib', 'b.py')).content, 'new\n')
        change = next(one for one in self.code.changes(self.task) if one['path'] == 'src/lib/b.py')
        self.assertEqual((change['additions'], change['deletions'], change['sha']), (1, 1, 's9'))
        self.assertIn('notes.md', [one['path'] for one in self.code.changes(self.task)])
        self.assertEqual(dict(self.code._tree(self.task)['files'])['src/lib/b.py'], 4)

    def test_should_drop_a_saved_file_back_as_it_was_from_the_change(self) -> None:
        self.code.read(self.task)
        box = type('Box', (), {'file_patch': lambda _self, base, path: ('s1', '')})()

        self.code.saved(self.task, box, 'notes.md', b'')

        self.assertNotIn('notes.md', [one['path'] for one in self.code.changes(self.task)])

    def test_should_read_the_whole_tree_when_none_was_kept(self) -> None:
        box = type('Box', (), {'file_patch': lambda _self, base, path: ('s1', '')})()

        with patch.object(SandboxCode, 'read') as read_whole:
            self.code.saved(self.task, box, 'notes.md', b'hi\n')

        read_whole.assert_called_once_with(self.task)

class EndpointsTests(TestCase):
    def setUp(self) -> None:
        self.task = seed_task()
        self.client = APIClient()
        self.client.force_authenticate(self.task.sprint.project.user)

    def test_should_give_the_studio_the_sandboxs_change_when_it_asks(self) -> None:
        change = {'path': 'notes.md', 'status': 'added', 'additions': 1, 'deletions': 0, 'patch': '+hi', 'sha': 's2'}
        with patch.object(SandboxCode, 'changes', return_value=[change]), \
                patch('apps.github.services.task_pr_service.TaskPrService.get_pr_files') as github:
            answer = self.client.get(f'/api/tasks/{self.task.pk}/pr/files/', {'machine': 'true'})

        self.assertEqual([one['path'] for one in answer.json()], ['notes.md'])
        github.assert_not_called()

    def test_should_answer_a_folder_from_the_sandbox_without_asking_github(self) -> None:
        from apps.projects.services.codebase_file_service import DirListing

        with patch.object(SandboxCode, 'entries', return_value=DirListing(path='', entries=[])), \
                patch('apps.github.services.task_branch_files._ensure_github_configured') as github:
            answer = self.client.get(f'/api/tasks/{self.task.pk}/branch/entries/')

        self.assertEqual(answer.status_code, 200)
        github.assert_not_called()


def _clone(folder: str) -> str:
    """A clone with one commit: `src/a.py` saying `one\ntwo`, `README.md`, `notes.md` not yet. Answers its sha."""
    import subprocess

    def git(*args: str) -> str:
        return subprocess.run(['git', '-C', folder, *args], capture_output=True, text=True, check=True).stdout.strip()

    git('init', '-q')
    Path(folder, 'src').mkdir()
    Path(folder, 'src', 'a.py').write_text('one\ntwo\n')
    Path(folder, 'README.md').write_text('# Atlas\nSays two once.\n')
    git('add', '.')
    git('-c', 'user.name=a', '-c', 'user.email=a@b', 'commit', '-qm', 'base')
    return git('rev-parse', 'HEAD')


class FromTheCloneTests(TestCase):
    """Every file the change does not touch is read from the project's clone at the base, and search runs there with
    the changed files laid over it."""

    def setUp(self) -> None:
        from tempfile import TemporaryDirectory

        from apps.projects.services.codebase_search import CodebaseSearch

        cache.clear()
        folder = TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        base = _clone(folder.name)
        snapshot = TreeSnapshot.from_output(OUTPUT.replace('::bsx:base def', f'::bsx:base {base}'))
        self.task = seed_task()
        Sandbox.objects.create(
            project=self.task.sprint.project, task=self.task, state=SandboxState.READY,
            container_id='c1', endpoint='http://bsx:8766',
        )
        tree = type('Tree', (), {'tree_snapshot': lambda _self, *, largest: snapshot})()
        for each in (
            patch.object(SandboxService, 'attach', return_value=tree),
            patch('apps.realtime_v2.RealtimeBus.task_live'),
            patch('apps.sandboxes.services.machine_reads.MachineReads.ask'),
            patch.object(SandboxCode, '_clone', return_value=CodebaseSearch(Path(folder.name))),
        ):
            each.start()
            self.addCleanup(each.stop)
        SandboxCode().read(self.task)

    def test_should_read_a_file_the_change_does_not_touch_from_the_clone(self) -> None:
        self.assertEqual(SandboxCode().file(self.task, ('README.md',)).content, '# Atlas\nSays two once.\n')

    def test_should_search_the_sandboxs_code_not_the_clones_alone(self) -> None:
        found = SandboxCode().search(self.task, 'hi', match_case=False, regex=False)

        self.assertEqual([each.path for each in found.files], ['notes.md'])

    def test_should_leave_out_what_the_sandbox_deleted_and_keep_the_rest(self) -> None:
        found = SandboxCode().search(self.task, 'two', match_case=False, regex=False)

        self.assertEqual([each.path for each in found.files], ['README.md', 'src/a.py'])
