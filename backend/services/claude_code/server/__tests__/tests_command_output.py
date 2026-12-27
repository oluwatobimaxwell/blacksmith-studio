"""A command's output, followed while it runs and passed on once it has
finished; every other tool's result stays with the agent."""

from __future__ import annotations

import asyncio
import subprocess
import tempfile
from pathlib import Path

from django.test import SimpleTestCase


def _tool(tool_id: str, name: str):
    from services.claude_code.server.events import TOOL, AgentEvent

    return AgentEvent(TOOL, id=tool_id, name=name, summary='')


def _result(tool_id: str, output: str, *, failed: bool = False):
    from services.claude_code.server.events import TOOL_RESULT, AgentEvent

    return AgentEvent(TOOL_RESULT, id=tool_id, failed=failed, size=len(output), output=output)


class CommandOutputsTests(SimpleTestCase):
    def test_should_pass_on_a_commands_output(self) -> None:
        from services.claude_code.server.command_outputs import CommandOutputs

        outputs = CommandOutputs()
        outputs.shape(_tool('toolu_1', 'Bash'))

        self.assertEqual(outputs.shape(_result('toolu_1', '3 passed')).detail['output'], '3 passed')

    def test_should_keep_a_refused_card_call_as_the_refusal_its_card_reads(self) -> None:
        import json

        from services.claude_code.server.command_outputs import CommandOutputs

        outputs = CommandOutputs()
        outputs.shape(_tool('toolu_9', 'mcp__blacksmith__mark_test_case'))
        kept = outputs.shape(_result('toolu_9', 'No test case with that id.', failed=True)).detail['output']

        self.assertEqual(json.loads(kept), {'ok': False, 'message': 'No test case with that id.'})

    def test_should_keep_a_failed_commands_output_as_it_is(self) -> None:
        from services.claude_code.server.command_outputs import CommandOutputs

        outputs = CommandOutputs()
        outputs.shape(_tool('toolu_8', 'Bash'))

        self.assertEqual(outputs.shape(_result('toolu_8', '1 failed', failed=True)).detail['output'], '1 failed')

    def test_should_pass_on_what_a_preview_step_answered(self) -> None:
        from services.claude_code.server.command_outputs import CommandOutputs

        outputs = CommandOutputs()
        outputs.shape(_tool('toolu_3', 'mcp__blacksmith__check_preview'))

        self.assertEqual(outputs.shape(_result('toolu_3', 'The studio can show it.')).detail['output'], 'The studio can show it.')

    def test_should_drop_what_any_other_tool_returned(self) -> None:
        """A file read is the repository's own content."""
        from services.claude_code.server.command_outputs import CommandOutputs

        outputs = CommandOutputs()
        outputs.shape(_tool('toolu_2', 'Read'))

        self.assertNotIn('output', outputs.shape(_result('toolu_2', 'SECRET = 1')).detail)

    def test_should_keep_only_the_end_of_a_long_output(self) -> None:
        from services.claude_code.server.command_outputs import MAX_OUTPUT_CHARS, CommandOutputs

        outputs = CommandOutputs()
        outputs.shape(_tool('toolu_1', 'Bash'))
        kept = outputs.shape(_result('toolu_1', 'x' * MAX_OUTPUT_CHARS + 'FAILED')).detail['output']

        self.assertEqual(len(kept), MAX_OUTPUT_CHARS)
        self.assertTrue(kept.endswith('FAILED'))


class CommandLogTests(SimpleTestCase):
    def setUp(self) -> None:
        from services.claude_code.server.command_log import CommandLog

        self.root = Path(tempfile.mkdtemp())
        self.log = CommandLog(root=self.root)
        self.events = []

    def _run(self, command: str) -> subprocess.CompletedProcess:
        return subprocess.run(
            ['bash', '-c', self.log.wrap(command, 'toolu_1')], capture_output=True, text=True, timeout=10,
        )

    def test_should_leave_what_the_agent_sees_as_it_was(self) -> None:
        ran = self._run('echo out; echo err >&2; exit 3')

        self.assertEqual((ran.stdout, ran.stderr, ran.returncode), ('out\n', 'err\n', 3))

    def test_should_survive_a_command_ending_in_a_comment(self) -> None:
        self.assertEqual(self._run('echo ok # the last word').stdout, 'ok\n')

    def test_should_survive_a_last_line_ending_in_a_continuation(self) -> None:
        """As the shell would have run it unwrapped."""
        command = 'echo ok \\'
        bare = subprocess.run(['bash', '-c', command], capture_output=True, text=True, timeout=10)

        ran = self._run(command)

        self.assertEqual((ran.stdout, ran.returncode), (bare.stdout, 0))

    def test_should_survive_a_command_that_is_only_a_comment(self) -> None:
        for command in ('# nothing to run', '   ', ''):
            self.assertEqual(self._run(command).returncode, 0, repr(command))

    def test_should_run_a_heredoc(self) -> None:
        self.assertEqual(self._run("cat <<'EOF'\nfrom a heredoc\nEOF").stdout, 'from a heredoc\n')

    def test_should_keep_a_cd_and_an_export_for_what_follows(self) -> None:
        wrapped = self.log.wrap('cd /tmp && export CHOSEN=yes', 'toolu_1')

        ran = subprocess.run(
            ['bash', '-c', f'{wrapped}\necho "$(pwd -P) $CHOSEN"'], capture_output=True, text=True, timeout=10,
        )

        self.assertEqual(ran.stdout.strip(), f"{Path('/tmp').resolve()} yes")

    def test_should_send_what_the_command_wrote_under_its_tool_call(self) -> None:
        self._run('echo out; echo err >&2')

        self.log.read(self.events.append)

        self.assertEqual([event.detail['id'] for event in self.events], ['toolu_1'])
        self.assertIn('out', self.events[0].detail['text'])
        self.assertIn('err', self.events[0].detail['text'])

    def test_should_send_only_what_is_new_each_time(self) -> None:
        self._run('echo first')
        self.log.read(self.events.append)
        self._run('echo second')
        self.log.read(self.events.append)

        self.assertEqual([event.detail['text'] for event in self.events], ['first\n', 'second\n'])

    def test_should_send_all_of_a_long_output_once_closed(self) -> None:
        """The end is what says how it went."""
        from services.claude_code.server.command_log import MAX_CHUNK_BYTES

        self._run(f"head -c {MAX_CHUNK_BYTES * 3} /dev/zero | tr '\\0' x; echo; echo FAILED")

        self.log.close(self.events.append)

        text = ''.join(event.detail['text'] for event in self.events)
        self.assertGreater(len(self.events), 1)
        self.assertEqual(len(text), MAX_CHUNK_BYTES * 3 + len('\nFAILED\n'))
        self.assertTrue(text.endswith('FAILED\n'))

    def test_should_keep_a_character_split_between_two_pieces_whole(self) -> None:
        from services.claude_code.server.command_log import MAX_CHUNK_BYTES

        self._run(f"head -c {MAX_CHUNK_BYTES - 1} /dev/zero | tr '\\0' x; printf 'é'")

        self.log.close(self.events.append)

        text = ''.join(event.detail['text'] for event in self.events)
        self.assertTrue(text.endswith('xé'))
        self.assertNotIn('\ufffd', text)

    def test_should_remove_its_files_once_closed(self) -> None:
        self._run('echo out')

        self.log.close(self.events.append)

        self.assertEqual(len(self.events), 1)
        self.assertEqual(list(self.root.iterdir()), [])


class GuardWrapTests(SimpleTestCase):
    def _check(self, tool_input: dict, *, log=True):
        from services.claude_code.server.command_guard import CommandGuard
        from services.claude_code.server.command_log import CommandLog

        guard = CommandGuard(log=CommandLog(root=Path(tempfile.mkdtemp())) if log else None)
        return asyncio.run(guard.check({'tool_input': tool_input}, 'toolu_1', None))

    def test_should_wrap_a_command_it_lets_through(self) -> None:
        answer = self._check({'command': 'pytest -q', 'description': 'Run the tests'})['hookSpecificOutput']

        self.assertEqual(answer['permissionDecision'], 'allow')
        self.assertIn('pytest -q', answer['updatedInput']['command'])
        self.assertIn('tee -a', answer['updatedInput']['command'])
        self.assertEqual(answer['updatedInput']['description'], 'Run the tests')

    def test_should_still_refuse_what_it_refuses(self) -> None:
        answer = self._check({'command': 'printenv'})['hookSpecificOutput']

        self.assertEqual(answer['permissionDecision'], 'deny')

    def test_should_leave_a_background_command_alone(self) -> None:
        self.assertEqual(self._check({'command': 'npm run dev', 'run_in_background': True}), {})

    def test_should_wrap_nothing_without_a_log(self) -> None:
        self.assertEqual(self._check({'command': 'pytest -q'}, log=False), {})
