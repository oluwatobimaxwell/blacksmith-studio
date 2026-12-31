"""`SAVE_FILE`, run by a real shell over a real folder, as a sandbox runs it."""

from __future__ import annotations

import hashlib
import os
import subprocess
import tempfile
from pathlib import Path

from django.test import SimpleTestCase

from services.developer.container.file_save import CHUNK_CHARS, NEW, FileSave
from services.developer.container.sandbox import FILE_PATCH


def _sha(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


class FileSaveTests(SimpleTestCase):
    def setUp(self) -> None:
        self.tree = Path(tempfile.mkdtemp())
        (self.tree / 'src').mkdir()
        self.file = self.tree / 'src' / 'a.py'
        self.file.write_bytes(b'a = 1\n')

    def _save(self, path: str, data: bytes, opened_sha: str) -> FileSave:
        argv = FileSave.argv(str(self.tree), path, data, opened_sha)
        done = subprocess.run(argv, capture_output=True, text=True, check=False)
        self.assertEqual(done.returncode, 0, done.stderr)
        return FileSave.from_output(done.stdout)

    def test_should_write_the_file_when_it_is_as_opened(self) -> None:
        result = self._save('src/a.py', b'a = 2\n', _sha(b'a = 1\n'))

        self.assertEqual(result.outcome, 'saved')
        self.assertEqual(self.file.read_bytes(), b'a = 2\n')

    def test_should_keep_the_file_mode(self) -> None:
        os.chmod(self.file, 0o755)

        self._save('src/a.py', b'#!/bin/sh\n', _sha(b'a = 1\n'))

        self.assertEqual(self.file.stat().st_mode & 0o777, 0o755)

    def test_should_name_the_sandbox_copy_when_it_moved_on(self) -> None:
        self.file.write_bytes(b'a = 3\n')

        result = self._save('src/a.py', b'a = 2\n', _sha(b'a = 1\n'))

        self.assertEqual(result.outcome, 'changed')
        self.assertEqual(result.theirs_sha, _sha(b'a = 3\n'))
        self.assertEqual(self.file.read_bytes(), b'a = 3\n')

    def test_should_write_over_the_copy_the_person_chose_to_replace(self) -> None:
        self.file.write_bytes(b'a = 3\n')

        result = self._save('src/a.py', b'a = 2\n', _sha(b'a = 3\n'))

        self.assertEqual(result.outcome, 'saved')
        self.assertEqual(self.file.read_bytes(), b'a = 2\n')

    def test_should_write_a_file_bigger_than_one_argument(self) -> None:
        data = os.urandom(CHUNK_CHARS)

        result = self._save('src/a.py', data, _sha(b'a = 1\n'))

        self.assertEqual(result.outcome, 'saved')
        self.assertEqual(self.file.read_bytes(), data)

    def test_should_empty_a_file(self) -> None:
        self._save('src/a.py', b'', _sha(b'a = 1\n'))

        self.assertEqual(self.file.read_bytes(), b'')

    def test_should_say_when_the_file_is_gone(self) -> None:
        self.file.unlink()

        self.assertEqual(self._save('src/a.py', b'x', _sha(b'a = 1\n')).outcome, 'gone')

    def test_should_add_a_new_file_with_its_folders(self) -> None:
        result = self._save('ui/media/icon.png', b'\x89PNG', NEW)

        self.assertEqual(result.outcome, 'saved')
        self.assertEqual((self.tree / 'ui' / 'media' / 'icon.png').read_bytes(), b'\x89PNG')

    def test_should_not_add_over_a_file_that_is_there(self) -> None:
        result = self._save('src/a.py', b'a = 3\n', NEW)

        self.assertEqual(result.outcome, 'changed')
        self.assertEqual(result.theirs_sha, _sha(b'a = 1\n'))
        self.assertEqual(self.file.read_bytes(), b'a = 1\n')

    def test_should_not_add_a_file_out_of_the_tree(self) -> None:
        result = self._save('../outside/icon.png', b'x', NEW)

        self.assertEqual(result.outcome, 'refused')
        self.assertFalse((self.tree.parent / 'outside').exists())

    def test_should_refuse_a_link(self) -> None:
        outside = Path(tempfile.mkdtemp()) / 'secret'
        outside.write_bytes(b'keep')
        (self.tree / 'link').symlink_to(outside)

        result = self._save('link', b'x', _sha(b'keep'))

        self.assertEqual(result.outcome, 'refused')
        self.assertEqual(outside.read_bytes(), b'keep')

    def test_should_refuse_a_path_out_of_the_tree(self) -> None:
        outside = self.tree.parent / f'{self.tree.name}-out'
        outside.write_bytes(b'keep')

        result = self._save(f'../{outside.name}', b'x', _sha(b'keep'))

        self.assertEqual(result.outcome, 'refused')
        self.assertEqual(outside.read_bytes(), b'keep')


class FilePatchTests(SimpleTestCase):
    """`FILE_PATCH`, run by a real shell over a real repository."""

    def setUp(self) -> None:
        self.tree = Path(tempfile.mkdtemp())
        run = lambda *args: subprocess.run(['git', '-C', str(self.tree), *args], check=True, capture_output=True)
        run('init', '-q', '-b', 'main')
        run('config', 'user.email', 'a@b.c')
        run('config', 'user.name', 'a')
        (self.tree / 'a.py').write_text('a = 1\n')
        run('add', '.')
        run('commit', '-q', '-m', 'base')
        self.base = subprocess.run(['git', '-C', str(self.tree), 'rev-parse', 'HEAD'], capture_output=True, text=True).stdout.strip()

    def _patch(self, path: str) -> tuple[str, str]:
        done = subprocess.run(['sh', '-c', FILE_PATCH, str(self.tree), self.base, path], capture_output=True, text=True, check=False)
        first, _, patch = done.stdout.partition('\n')
        return first, patch

    def test_should_name_the_blob_and_print_the_change(self) -> None:
        (self.tree / 'a.py').write_text('a = 2\n')
        expected_sha = subprocess.run(['git', '-C', str(self.tree), 'hash-object', 'a.py'], capture_output=True, text=True).stdout.strip()

        first, patch = self._patch('a.py')

        self.assertEqual(first, f'::bsx:sha {expected_sha}')
        self.assertIn('+a = 2', patch)

    def test_should_diff_a_file_git_does_not_track_against_nothing(self) -> None:
        (self.tree / 'new.py').write_text('x\n')

        _, patch = self._patch('new.py')

        self.assertIn('new file mode', patch)

    def test_should_print_no_change_for_a_file_as_it_was(self) -> None:
        _, patch = self._patch('a.py')

        self.assertEqual(patch.strip(), '')
