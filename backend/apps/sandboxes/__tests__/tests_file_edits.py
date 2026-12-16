"""An edit's file, read back from the sandbox the moment the edit lands."""

from __future__ import annotations

from unittest import mock

from django.test import SimpleTestCase

from services.developer.github.file_change import FileChange

from apps.sandboxes.services.file_edits import FILE_CHANGE, MAX_PATCH_CHARS, FileEdits

TREE = '/workspace/.worktrees/job/tree'
CHANGE = FileChange(path='api/views.py', status='modified', additions=2, deletions=1, patch='@@ -1 +1,2 @@\n+x')


def _edit(tool_id: str = 'toolu_1', name: str = 'Edit', path: str = f'{TREE}/api/views.py') -> dict:
    return {'kind': 'tool', 'id': tool_id, 'name': name, 'summary': '', 'path': path}


def _result(tool_id: str = 'toolu_1', failed: bool = False) -> dict:
    return {'kind': 'tool_result', 'id': tool_id, 'failed': failed, 'size': 10}


class FileEditsTests(SimpleTestCase):
    def setUp(self) -> None:
        self.box = mock.Mock()
        self.box.change_since.return_value = CHANGE
        self.edits = FileEdits(self.box, 'basesha')

    def test_should_read_the_file_back_once_the_edit_lands(self) -> None:
        self.assertIsNone(self.edits.after(_edit()))

        event = self.edits.after(_result())

        self.box.change_since.assert_called_once_with('basesha', 'api/views.py')
        self.assertEqual(event['kind'], FILE_CHANGE)
        self.assertEqual(event['id'], 'toolu_1')
        self.assertEqual(event['change']['additions'], 2)

    def test_should_read_nothing_back_for_an_edit_that_failed(self) -> None:
        self.edits.after(_edit())

        self.assertIsNone(self.edits.after(_result(failed=True)))
        self.box.change_since.assert_not_called()

    def test_should_leave_other_tools_alone(self) -> None:
        self.edits.after(_edit(name='Read'))

        self.assertIsNone(self.edits.after(_result()))
        self.box.change_since.assert_not_called()

    def test_should_leave_a_file_outside_the_tree_alone(self) -> None:
        self.edits.after(_edit(path='/tmp/scratch.py'))

        self.assertIsNone(self.edits.after(_result()))

    def test_should_not_inline_a_patch_too_large_to_show(self) -> None:
        self.box.change_since.return_value = FileChange(
            path='big.json', status='added', additions=1, deletions=0, patch='+' * (MAX_PATCH_CHARS + 1),
        )
        self.edits.after(_edit(path=f'{TREE}/big.json'))

        self.assertIsNone(self.edits.after(_result())['change']['patch'])

    def test_should_not_let_a_failed_read_stop_the_run(self) -> None:
        self.box.change_since.side_effect = RuntimeError('launcher gone')
        self.edits.after(_edit())

        self.assertIsNone(self.edits.after(_result()))

    def test_should_read_nothing_without_a_base(self) -> None:
        edits = FileEdits(self.box, '')
        edits.after(_edit())

        self.assertIsNone(edits.after(_result()))
