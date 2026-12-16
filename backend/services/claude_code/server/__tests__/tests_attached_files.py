"""Files the developer sent, saved where the agent can open them and git cannot see them."""

from __future__ import annotations

import io
import subprocess
import tempfile
from pathlib import Path
from unittest.mock import patch

from django.test import SimpleTestCase

from services.claude_code.server.attached_files import AttachedFiles

URLOPEN = 'services.claude_code.server.attached_files.urllib.request.urlopen'


class AttachedFilesTests(SimpleTestCase):
    def setUp(self) -> None:
        self._dir = tempfile.TemporaryDirectory()
        self.tree = Path(self._dir.name)
        subprocess.run(['git', 'init', '-q', str(self.tree)], check=True)

    def tearDown(self) -> None:
        self._dir.cleanup()

    def test_should_save_each_file_in_the_tree_and_say_where(self) -> None:
        with patch(URLOPEN, return_value=io.BytesIO(b'\x89PNG')):
            text = AttachedFiles(self.tree).with_files('Why does this fail?', [{'name': 'error shot.png', 'url': 'https://b/x'}])

        saved = next((self.tree / AttachedFiles.DIR).iterdir())
        self.assertEqual(saved.read_bytes(), b'\x89PNG')
        self.assertTrue(text.startswith('Why does this fail?'))
        self.assertIn(f'`{AttachedFiles.DIR}/{saved.name}`', text)
        self.assertTrue(saved.name.endswith('-error-shot.png'))

    def test_should_keep_the_files_out_of_git(self) -> None:
        with patch(URLOPEN, return_value=io.BytesIO(b'data')):
            AttachedFiles(self.tree).with_files('', [{'name': 'notes.txt', 'url': 'https://b/x'}])

        status = subprocess.run(['git', '-C', str(self.tree), 'status', '--porcelain'], capture_output=True, text=True).stdout
        self.assertEqual(status, '')

    def test_should_still_send_the_message_when_a_file_cannot_be_fetched(self) -> None:
        with patch(URLOPEN, side_effect=OSError('gone')):
            text = AttachedFiles(self.tree).with_files('Look at this', [{'name': 'shot.png', 'url': 'https://b/x'}])

        self.assertIn('shot.png: could not be fetched', text)

    def test_should_show_a_picture_by_its_lasting_link_and_still_save_its_file(self) -> None:
        sent = [{'name': 'shot.png', 'url': 'https://b/x', 'link': 'https://api/chat-pictures/t'}, {'name': 'notes.txt', 'url': 'https://b/y'}]
        with patch(URLOPEN, side_effect=lambda *a, **k: io.BytesIO(b'data')):
            content = AttachedFiles(self.tree).with_files('Match this', sent)

        text, picture = content
        self.assertTrue(text['text'].startswith('Match this'))
        self.assertIn('the picture is in this message', text['text'])
        self.assertEqual(picture, {'type': 'image', 'source': {'type': 'url', 'url': 'https://api/chat-pictures/t'}})
        self.assertEqual(len(list((self.tree / AttachedFiles.DIR).iterdir())), 2)

    def test_should_still_show_a_picture_whose_file_could_not_be_saved(self) -> None:
        with patch(URLOPEN, side_effect=OSError('gone')):
            text, picture = AttachedFiles(self.tree).with_files('', [{'name': 'shot.png', 'url': 'https://b/x', 'link': 'https://api/p'}])

        self.assertIn('shot.png: the picture is in this message, but its file could not be saved', text['text'])
        self.assertEqual(picture['source']['url'], 'https://api/p')

    def test_should_leave_a_message_without_files_as_it_was(self) -> None:
        self.assertEqual(AttachedFiles(self.tree).with_files('Hi', []), 'Hi')

    def test_should_refuse_files_that_are_not_names_and_links(self) -> None:
        for raw in ('x', [{'name': 'a'}], [{'name': '', 'url': 'https://b'}], [{'name': 'a', 'url': 'file:///etc/passwd'}],
                    [{'name': 'a', 'url': 'https://b'}] * 11, [{'name': 'a', 'url': 'https://b', 'link': 'file:///etc/passwd'}]):
            with self.subTest(raw=raw):
                self.assertIsNone(AttachedFiles.parse(raw))
        self.assertEqual(AttachedFiles.parse(None), [])
