"""The agent's task list is kept whole from its one-task-at-a-time calls, as the checklist the chat draws."""

from __future__ import annotations

from django.test import SimpleTestCase

from services.claude_code.server.events import TOOL_RESULT, AgentEvent
from services.claude_code.server.task_board import TaskBoard


def _call(call_id, name, payload):
    block = type('ToolUseBlock', (), {'id': call_id, 'name': name, 'input': payload})()
    return next(iter(AgentEvent._from_blocks([block])))


def _result(call_id, output, failed=False):
    return AgentEvent(TOOL_RESULT, id=call_id, failed=failed, size=len(output), output=output)


class TaskBoardTests(SimpleTestCase):
    def setUp(self) -> None:
        self.board = TaskBoard()

    def _make(self, call_id, subject, number):
        made = self.board.shape(_call(call_id, 'TaskCreate', {'subject': subject, 'description': 'Why.'}))
        self.board.shape(_result(call_id, f'Task #{number} created successfully: {subject}'))
        return made

    def _statuses(self, event):
        return [(task['id'], task['status']) for task in event.detail['todo']['tasks']]

    def test_should_carry_the_whole_list_in_place_of_the_call(self) -> None:
        made = self._make('tu-1', 'Write the retry', 1)

        self.assertNotIn('task', made.detail)
        self.assertEqual(made.detail['todo']['tasks'][0]['subject'], 'Write the retry')
        self.assertEqual(made.detail['todo']['tasks'][0]['status'], 'pending')

    def test_should_change_a_task_by_the_number_its_result_gave_it(self) -> None:
        self._make('tu-1', 'Write the retry', 1)
        self._make('tu-2', 'Run the tests', 2)

        moved = self.board.shape(_call('tu-3', 'TaskUpdate', {'taskId': '1', 'status': 'in_progress', 'activeForm': 'Writing the retry'}))

        self.assertEqual(self._statuses(moved), [('1', 'in_progress'), ('2', 'pending')])
        self.assertEqual(moved.detail['todo']['tasks'][0]['active_form'], 'Writing the retry')

    def test_should_take_a_deleted_task_off_and_drop_one_the_cli_refused(self) -> None:
        self._make('tu-1', 'Write the retry', 1)
        self.board.shape(_call('tu-2', 'TaskCreate', {'subject': 'Twice'}))
        self.board.shape(_result('tu-2', 'Could not make it', failed=True))

        gone = self.board.shape(_call('tu-3', 'TaskUpdate', {'taskId': '1', 'status': 'deleted'}))

        self.assertEqual(gone.detail['todo']['tasks'], [])

    def test_should_start_a_new_list_once_every_task_is_done(self) -> None:
        self._make('tu-1', 'Write the retry', 1)
        self.board.shape(_call('tu-2', 'TaskUpdate', {'taskId': '1', 'status': 'completed'}))

        fresh = self._make('tu-3', 'Fix the review notes', 2)

        self.assertEqual([task['subject'] for task in fresh.detail['todo']['tasks']], ['Fix the review notes'])

    def test_should_number_each_new_list(self) -> None:
        first = self._make('tu-1', 'Write the retry', 1)
        self.board.shape(_call('tu-2', 'TaskUpdate', {'taskId': '1', 'status': 'completed'}))

        second = self._make('tu-3', 'Fix the review notes', 2)

        self.assertEqual((first.detail['todo']['list'], second.detail['todo']['list']), (1, 2))

    def test_should_carry_nothing_for_a_call_that_changes_nothing(self) -> None:
        self._make('tu-1', 'Write the retry', 1)

        read = self.board.shape(_call('tu-2', 'TaskList', {}))
        unknown = self.board.shape(_call('tu-3', 'TaskUpdate', {'taskId': '9', 'status': 'completed'}))
        same = self.board.shape(_call('tu-4', 'TaskUpdate', {'taskId': '1', 'status': 'pending'}))

        self.assertEqual([event.detail.get('todo') for event in (read, unknown, same)], [None, None, None])
        self.assertNotIn('task', read.detail)

    def test_should_leave_other_tools_alone(self) -> None:
        event = self.board.shape(_call('tu-1', 'Read', {'file_path': 'a.py'}))

        self.assertNotIn('todo', event.detail)
