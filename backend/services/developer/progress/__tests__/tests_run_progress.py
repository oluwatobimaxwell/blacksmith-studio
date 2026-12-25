"""A run's own words beside its steps: each finished paragraph kept, the
one being written sent as it grows."""

from __future__ import annotations

import json
from unittest import mock

from django.test import SimpleTestCase

from services.developer.progress import RunProgress, WorkProgress, WorkTrail


def _run_progress():
    trail = mock.Mock()
    trail.push.return_value = 3
    return RunProgress(key='run-1', project_id='p', task_id='t', owner_id=7, trail=trail), trail


class RunProgressProseTests(SimpleTestCase):
    def test_should_keep_a_finished_paragraph_as_something_said(self) -> None:
        progress, trail = _run_progress()

        with mock.patch.object(RunProgress, 'announce_step') as announce:
            progress.step({'kind': 'text', 'text': 'I will reuse the logout hook.'})

        self.assertEqual(trail.push.call_args.args, ('run-1', 'I will reuse the logout hook.'))
        self.assertEqual(trail.push.call_args.kwargs['kind'], 'said')
        line, seq, kind, at, _ = announce.call_args.args
        self.assertEqual((line, seq, kind), ('I will reuse the logout hook.', 3, 'said'))
        self.assertEqual(at, trail.push.call_args.kwargs['at'])

    def test_should_keep_tool_steps_as_steps(self) -> None:
        progress, trail = _run_progress()

        with mock.patch.object(RunProgress, 'announce_step'):
            progress.step({'kind': 'log', 'line': 'cloning the tree'})

        self.assertEqual(trail.push.call_args.kwargs['kind'], 'step')

    def test_should_send_the_paragraph_being_written_without_keeping_it(self) -> None:
        progress, trail = _run_progress()

        with mock.patch.object(RunProgress, 'announce_typing') as typing:
            progress = RunProgress(key='run-1', project_id='p', task_id='t', trail=trail)
            progress.step({'kind': 'text_delta', 'text': 'I will'})

        typing.assert_called_once_with('I will')
        trail.push.assert_not_called()

    def test_should_publish_typing_under_the_run_to_its_chat_owner(self) -> None:
        progress, _ = _run_progress()

        with mock.patch('apps.realtime_v2.RealtimeBus') as bus:
            progress.step({'kind': 'text_delta', 'text': 'I will'})

        bus.task_typing.publish_to_owner.assert_called_once_with(
            'p', 7, 'typing', run_id='run-1', task_id='t', text='I will',
        )

    def test_should_keep_a_command_for_the_server_whole_for_the_card_it_is_allowed_from(self) -> None:
        progress, trail = _run_progress()
        asked = {'command': 'df -h', 'why': 'To see the disk.'}

        with mock.patch.object(RunProgress, 'announce_step'):
            progress.step({'kind': 'tool', 'id': 'toolu_9', 'name': 'mcp__blacksmith__run_on_server', 'permit': asked})

        self.assertEqual(json.loads(trail.push.call_args.args[1]), asked)
        self.assertEqual(trail.push.call_args.kwargs['kind'], 'permit')

    def test_should_keep_a_preview_step_whole_for_its_card(self) -> None:
        progress, trail = _run_progress()
        called = {'tool': 'deploy_branch', 'why': 'To show the branch.'}

        with mock.patch.object(RunProgress, 'announce_step'):
            progress.step({'kind': 'tool', 'id': 'toolu_4', 'name': 'mcp__blacksmith__deploy_branch', 'preview': called})

        self.assertEqual(json.loads(trail.push.call_args.args[1]), called)
        self.assertEqual(trail.push.call_args.kwargs['kind'], 'preview')

    def test_should_keep_an_artifact_written_whole_for_its_card(self) -> None:
        progress, trail = _run_progress()
        called = {'tool': 'write_document', 'title': 'Booking rules', 'document_id': ''}

        with mock.patch.object(RunProgress, 'announce_step'):
            progress.step({'kind': 'tool', 'id': 'toolu_5', 'name': 'mcp__blacksmith__write_document', 'artefact': called})

        self.assertEqual(json.loads(trail.push.call_args.args[1]), called)
        self.assertEqual(trail.push.call_args.kwargs['kind'], 'artefact')

    def test_should_keep_an_app_made_whole_for_its_card(self) -> None:
        progress, trail = _run_progress()
        called = {'tool': 'start_app', 'id': 'acme.savings', 'name': 'Savings'}

        with mock.patch.object(RunProgress, 'announce_step'):
            progress.step({'kind': 'tool', 'id': 'toolu_7', 'name': 'mcp__blacksmith__start_app', 'app': called})

        self.assertEqual(json.loads(trail.push.call_args.args[1]), called)
        self.assertEqual(trail.push.call_args.kwargs['kind'], 'app')

    def test_should_keep_work_in_an_apps_folder_for_the_apps_card(self) -> None:
        progress, trail = _run_progress()
        path = '/workspace/.worktrees/apps/acme.savings/ui/app.tsx'

        with mock.patch.object(RunProgress, 'announce_step'):
            progress.step({'kind': 'tool', 'id': 'toolu_8', 'name': 'Edit', 'path': path, 'summary': f'file_path={path}'})

        self.assertEqual(
            json.loads(trail.push.call_args.args[1]),
            {'tool': 'work', 'id': 'acme.savings', 'line': 'editing `ui/app.tsx`'},
        )
        self.assertEqual(trail.push.call_args.kwargs['kind'], 'app')

    def test_should_keep_work_on_the_repository_as_a_step(self) -> None:
        progress, trail = _run_progress()
        path = '/workspace/.worktrees/job/tree/src/app.py'

        with mock.patch.object(RunProgress, 'announce_step'):
            progress.step({'kind': 'tool', 'id': 'toolu_9', 'name': 'Read', 'path': path, 'summary': f'file_path={path}'})

        self.assertEqual(trail.push.call_args.kwargs['kind'], 'step')

    def test_should_keep_the_findings_the_agent_acted_on(self) -> None:
        progress, trail = _run_progress()
        called = {'tool': 'mute_security_findings', 'finding_ids': ['f-1']}

        with mock.patch.object(RunProgress, 'announce_step'):
            progress.step({'kind': 'tool', 'id': 'toolu_6', 'name': 'mcp__blacksmith__mute_security_findings', 'security': called})

        self.assertEqual(json.loads(trail.push.call_args.args[1]), called)
        self.assertEqual(trail.push.call_args.kwargs['kind'], 'security')

    def test_should_keep_a_flow_ticket_call_for_its_card(self) -> None:
        progress, trail = _run_progress()
        called = {'tool': 'set_task_status', 'task_id': 't-1', 'part': '', 'status': 'specs'}

        with mock.patch.object(RunProgress, 'announce_step'):
            progress.step({'kind': 'tool', 'id': 'toolu_7', 'name': 'mcp__blacksmith__set_task_status', 'flow': called})

        self.assertEqual(json.loads(trail.push.call_args.args[1]), called)
        self.assertEqual(trail.push.call_args.kwargs['kind'], 'flow')

    def test_should_leave_a_review_trail_as_it_was(self) -> None:
        """Only the work flow's runs speak. The review drawer has no
        place for prose."""
        trail = mock.Mock()
        progress = WorkProgress(key=11, project_id='p', trail=trail)

        with mock.patch.object(WorkProgress, '_publish'):
            progress.step({'kind': 'text', 'text': 'Looks fine.'})

        trail.push.assert_not_called()


class TrailKindTests(SimpleTestCase):
    def test_should_read_an_entry_kept_before_kinds_as_a_step(self) -> None:
        steps = WorkTrail.steps([json.dumps({'seq': 1, 'line': 'reading `a.py`'})])

        self.assertEqual(steps[0].as_dict(), {'seq': 1, 'line': 'reading `a.py`', 'kind': 'step', 'at': None, 'ref': ''})

    def test_should_keep_when_a_step_happened(self) -> None:
        steps = WorkTrail.steps([json.dumps({'seq': 1, 'line': 'x', 'at': '2026-09-24T10:00:00+00:00'})])

        self.assertEqual(steps[0].at, '2026-09-24T10:00:00+00:00')

    def test_should_read_back_something_said(self) -> None:
        steps = WorkTrail.steps([json.dumps({'seq': 2, 'line': 'Done.', 'kind': 'said'})])

        self.assertEqual(steps[0].kind, 'said')


class CommandOutputTests(SimpleTestCase):
    """What a command writes, beside its step, for whoever opens it."""

    def test_should_keep_output_and_send_all_of_it_so_far(self) -> None:
        """Each message carries the output as it stands, so the newest is
        all a reader needs."""
        progress, trail = _run_progress()
        trail.add_output.return_value = 'collecting\n3 passed\n'

        with mock.patch('apps.realtime_v2.RealtimeBus') as bus:
            progress.step({'kind': 'tool_output', 'id': 'toolu_1', 'text': '3 passed\n'})

        trail.add_output.assert_called_once_with('run-1', 'toolu_1', '3 passed\n', whole=False)
        bus.task_output.publish_to_owner.assert_called_once_with(
            'p', 7, 'output', run_id='run-1', task_id='t', ref='toolu_1', text='collecting\n3 passed\n', whole=False,
        )

    def test_should_replace_it_with_all_of_it_once_the_command_finishes(self) -> None:
        progress, trail = _run_progress()
        trail.add_output.return_value = 'all 3 passed'

        with mock.patch('apps.realtime_v2.RealtimeBus'):
            progress.step({'kind': 'tool_result', 'id': 'toolu_1', 'output': 'all 3 passed'})

        trail.add_output.assert_called_once_with('run-1', 'toolu_1', 'all 3 passed', whole=True)
        trail.push.assert_not_called()

    def test_should_not_add_a_late_piece_to_output_already_whole(self) -> None:
        """A command's file is polled, so a piece can land after its result."""
        progress, trail = _run_progress()
        trail.add_output.return_value = 'all 3 passed'

        with mock.patch('apps.realtime_v2.RealtimeBus'):
            progress.step({'kind': 'tool_result', 'id': 'toolu_1', 'output': 'all 3 passed'})
            progress.step({'kind': 'tool_output', 'id': 'toolu_1', 'text': '3 passed'})

        trail.add_output.assert_called_once_with('run-1', 'toolu_1', 'all 3 passed', whole=True)

    def test_should_ignore_a_result_that_carries_no_output(self) -> None:
        progress, trail = _run_progress()

        progress.step({'kind': 'tool_result', 'id': 'toolu_1', 'failed': False, 'size': 120})

        trail.add_output.assert_not_called()


class EditedFileTests(SimpleTestCase):
    """The file an edit left, beside its step, for whoever opens it."""

    CHANGE = {'path': 'api/views.py', 'status': 'modified', 'additions': 2, 'deletions': 1, 'patch': '@@ -1 +1,2 @@'}

    def test_should_keep_and_send_the_file_an_edit_left(self) -> None:
        progress, trail = _run_progress()

        with mock.patch('apps.realtime_v2.RealtimeBus') as bus:
            progress.step({'kind': 'file_change', 'id': 'toolu_1', 'change': self.CHANGE})

        trail.keep_file.assert_called_once_with('run-1', 'toolu_1', self.CHANGE)
        bus.task_output.publish_to_owner.assert_called_once_with(
            'p', 7, 'file', run_id='run-1', task_id='t', ref='toolu_1', change=self.CHANGE,
        )
        trail.push.assert_not_called()

    def test_should_ignore_one_that_names_no_step(self) -> None:
        progress, trail = _run_progress()

        progress.step({'kind': 'file_change', 'change': self.CHANGE})

        trail.keep_file.assert_not_called()



class AskStepTests(SimpleTestCase):
    """A question the teammate put to the developer is kept whole, for the card it is drawn as."""

    def test_should_keep_the_question_whole_as_an_ask(self) -> None:
        progress, trail = _run_progress()
        asked = {'questions': [{'question': 'Which one?', 'header': 'Pick', 'multiSelect': False,
                                'options': [{'label': 'A', 'description': 'Cheap.'}]}]}

        with mock.patch.object(RunProgress, 'announce_step'):
            progress.step({'kind': 'tool', 'id': 'tu-1', 'name': 'AskUserQuestion', 'ask': asked})

        self.assertEqual(json.loads(trail.push.call_args.args[1]), asked)
        self.assertEqual(trail.push.call_args.kwargs['kind'], 'ask')

    def test_should_keep_the_answer_with_the_question_it_answers(self) -> None:
        progress, trail = _run_progress()

        with mock.patch.object(RunProgress, 'announce_step'):
            progress.step({'kind': 'answered', 'id': 'tu-1', 'answers': {'Which one?': 'A'}, 'annotations': {}})
            answered = json.loads(trail.push.call_args.args[1])
            progress.step({'kind': 'answered', 'id': 'tu-2', 'skipped': True})

        self.assertEqual(answered, {'question': 'tu-1', 'answers': {'Which one?': 'A'}, 'annotations': {}})
        self.assertEqual(json.loads(trail.push.call_args.args[1]), {'question': 'tu-2', 'skipped': True})
        self.assertEqual(trail.push.call_args.kwargs['kind'], 'answer')

    def test_should_keep_a_plan_whole_and_the_decision_on_it(self) -> None:
        progress, trail = _run_progress()

        with mock.patch.object(RunProgress, 'announce_step'):
            progress.step({'kind': 'tool', 'id': 'p-1', 'name': 'ExitPlanMode', 'plan': {'plan': '1. Add it.'}})
            presented = (json.loads(trail.push.call_args.args[1]), trail.push.call_args.kwargs['kind'])
            progress.step({'kind': 'answered', 'id': 'p-1', 'approved': True})
            approved = json.loads(trail.push.call_args.args[1])
            progress.step({'kind': 'answered', 'id': 'p-2', 'note': 'Smaller steps'})

        self.assertEqual(presented, ({'plan': '1. Add it.'}, 'plan'))
        self.assertEqual(approved, {'question': 'p-1', 'approved': True})
        self.assertEqual(json.loads(trail.push.call_args.args[1]), {'question': 'p-2', 'note': 'Smaller steps'})

    def test_should_keep_when_the_reply_starts_and_stops_planning(self) -> None:
        progress, trail = _run_progress()

        with mock.patch.object(RunProgress, 'announce_step'):
            progress.step({'kind': 'planning', 'on': True})

        self.assertEqual((json.loads(trail.push.call_args.args[1]), trail.push.call_args.kwargs['kind']), ({'on': True}, 'planning'))

    def test_should_keep_what_the_agent_suggests_sending_next(self) -> None:
        progress, trail = _run_progress()

        with mock.patch.object(RunProgress, 'announce_step'):
            progress.step({'kind': 'suggestion', 'text': 'Add a test for the --shout flag'})

        self.assertEqual(
            (trail.push.call_args.args[1], trail.push.call_args.kwargs['kind']), ('Add a test for the --shout flag', 'suggestion'),
        )
