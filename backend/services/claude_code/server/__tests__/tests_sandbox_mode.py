"""A writing run in a sandbox gets the whole shell, screened for the
ordinary slip; everywhere else it keeps the narrow tool list."""

from __future__ import annotations

import asyncio
from unittest import mock

from django.test import SimpleTestCase


class SandboxModeTests(SimpleTestCase):
    def test_should_keep_the_narrow_tools_on_the_shared_sidecar(self) -> None:
        from services.claude_code.server.config import config

        with mock.patch.object(config, 'sandboxed', False):
            mode = config.mode(write=True)

        self.assertEqual(mode.name, 'write')
        self.assertNotIn('Bash', mode.tools)

    def test_should_give_a_sandboxed_writing_run_the_whole_shell(self) -> None:
        from services.claude_code.server.config import config

        with mock.patch.object(config, 'sandboxed', True):
            mode = config.mode(write=True)

        self.assertEqual(mode.name, 'sandboxed')
        self.assertIn('Bash', mode.tools)

    def test_should_let_a_sandboxed_run_search_and_read_the_web(self) -> None:
        from services.claude_code.server.config import config

        with mock.patch.object(config, 'sandboxed', True):
            mode = config.mode(write=True)

        self.assertIn('WebFetch', mode.tools)
        self.assertIn('WebSearch', mode.tools)

    def test_should_tell_a_chat_session_to_answer_the_developer_rather_than_finish_a_task(self) -> None:
        from services.claude_code.server.config import config

        with mock.patch.object(config, 'sandboxed', True):
            mode = config.mode(write=True, chat=True)

        self.assertEqual(mode.name, 'chat')
        self.assertIn('Bash', mode.tools)
        self.assertIn('A question gets an answer', mode.system_prompt)
        self.assertIn('Do not run tests, install packages', mode.system_prompt)
        self.assertNotIn('prove it works', mode.system_prompt)

    def test_should_keep_an_unattended_sandboxed_run_on_its_task_prompt(self) -> None:
        from services.claude_code.server.config import config

        with mock.patch.object(config, 'sandboxed', True):
            self.assertIn('prove it works', config.mode(write=True).system_prompt)

    def test_should_keep_a_sandboxed_reading_run_a_reader(self) -> None:
        from services.claude_code.server.config import config

        with mock.patch.object(config, 'sandboxed', True):
            mode = config.mode()

        self.assertEqual(mode.name, 'read')
        self.assertNotIn('Bash', mode.tools)

    def test_should_tell_the_agent_the_budget_it_actually_has(self) -> None:
        from services.claude_code.server.config import config

        self.assertIn(str(config.sandbox_mode.max_turns), config.sandbox_mode.system_prompt)

    def test_should_let_a_test_suite_outlast_the_default_command_timeout(self) -> None:
        from services.claude_code.server.config import config

        self.assertEqual(dict(config.sandbox_mode.env)['BASH_MAX_TIMEOUT_MS'], '600000')


class CommandGuardTests(SimpleTestCase):
    def _refusal(self, command: str) -> str | None:
        from services.claude_code.server.command_guard import CommandGuard

        return CommandGuard.refusal(command)

    def test_should_refuse_printing_the_environment(self) -> None:
        for command in ('env', 'env -0', 'env | grep KEY', 'env -u DEBUG', 'printenv HOME', 'ls && env', 'echo $(env)', 'export -p', 'cat /proc/1/environ'):
            self.assertIsNotNone(self._refusal(command), command)

    def test_should_refuse_reaching_other_machines(self) -> None:
        for command in ('ssh host', 'nc example.com 80', 'curl https://example.com; ssh host'):
            self.assertIsNotNone(self._refusal(command), command)

    def test_should_let_ordinary_work_through(self) -> None:
        for command in (
            'pytest -q apps/sandboxes',
            'python -m venv .venv && .venv/bin/pip install -r requirements.txt',
            'cat .env.example',
            'yarn install && yarn test',
            'curl -s http://localhost:8000/health',
            'env DATABASE_URL=postgresql://postgres@localhost:5432/postgres pytest -q',
            'env -u DEBUG DJANGO_ENV=test python manage.py test',
            'git push origin HEAD',
            'start-postgres',
            'gh pr create --title "C4TTR-004: Kinds" --body "What changed"',
            'gh pr view --json url',
            'gh auth status',
        ):
            self.assertIsNone(self._refusal(command), command)

    def test_should_leave_merging_to_the_developer(self) -> None:
        for command in ('gh pr merge 12 --squash', 'cd app && gh pr merge', '/usr/bin/gh pr merge 3',
                        'gh api -X PUT repos/acme/atlas/pulls/12/merge'):
            with self.subTest(command=command):
                self.assertIn('Merging is done by the developer', self._refusal(command) or '')
        for command in ('gh pr view 12', 'gh pr create --fill', 'git merge origin/main', 'gh pr checks'):
            with self.subTest(command=command):
                self.assertIsNone(self._refusal(command))

    def test_should_refuse_reading_the_github_token(self) -> None:
        for command in (
            'cat ~/.blacksmith/tools-address',
            'cat /tmp/.blacksmith/tools-address',
            'ls -la $HOME/.blacksmith/',
            'gh auth token',
            'gh auth status --show-token',
            'gh auth status -t',
        ):
            self.assertEqual(self._refusal(command), 'Reading the GitHub token is not allowed here.', command)

    def test_should_let_a_fetch_through(self) -> None:
        for command in (
            'curl https://example.com',
            'wget -qO- https://docs.python.org/3/',
            'curl localhost:3000',
            'curl -fsSL -o page.html http://127.0.0.1:8000/',
            'curl -H "Accept: application/json" -X POST -d \'{"a": 1}\' http://localhost:8000/api/',
            'curl -s http://[::1]:5173/ > out.html',
            'curl -s http://localhost:8000/health 2>&1 | tail -5',
            'wget -qO- http://0.0.0.0:8080/',
            'curl --max-time 5 --url http://localhost:8000/',
        ):
            self.assertIsNone(self._refusal(command), command)

    def test_should_answer_the_cli_with_a_denial_and_its_reason(self) -> None:
        from services.claude_code.server.command_guard import CommandGuard

        answer = asyncio.run(CommandGuard().check({'tool_input': {'command': 'printenv'}}, None, None))

        self.assertEqual(answer['hookSpecificOutput']['permissionDecision'], 'deny')
        self.assertIn('environment', answer['hookSpecificOutput']['permissionDecisionReason'])

    def test_should_say_nothing_to_a_command_it_allows(self) -> None:
        from services.claude_code.server.command_guard import CommandGuard

        self.assertEqual(asyncio.run(CommandGuard().check({'tool_input': {'command': 'ls'}}, None, None)), {})


class SidecarTokenTests(SimpleTestCase):
    """In a sandbox, only a caller holding its token may start or feed a run."""

    def _allowed(self, *, sandboxed: bool, token: str, sent: str | None) -> tuple[bool, int | None]:
        from services.claude_code.server.config import config
        from services.claude_code.server.handler import ClaudeCodeHandler

        handler = ClaudeCodeHandler.__new__(ClaudeCodeHandler)
        handler.headers = {'Authorization': sent} if sent is not None else {}
        handler.client_address = ('10.0.0.9', 1)
        handler._send = mock.Mock()
        with mock.patch.object(config, 'sandboxed', sandboxed), mock.patch.object(config, 'sidecar_token', token):
            allowed = handler._is_caller_allowed()
        status = handler._send.call_args.args[0] if handler._send.called else None
        return allowed, status

    def test_should_let_the_holder_of_the_token_in(self) -> None:
        self.assertEqual(self._allowed(sandboxed=True, token='s' * 64, sent='Bearer ' + 's' * 64), (True, None))

    def test_should_refuse_another_sandbox_without_it(self) -> None:
        self.assertEqual(self._allowed(sandboxed=True, token='s' * 64, sent=None), (False, 401))
        self.assertEqual(self._allowed(sandboxed=True, token='s' * 64, sent='Bearer ' + 'x' * 64), (False, 401))

    def test_should_refuse_everything_in_a_sandbox_started_without_one(self) -> None:
        self.assertEqual(self._allowed(sandboxed=True, token='', sent='Bearer '), (False, 401))

    def test_should_leave_the_shared_sidecar_without_a_token_as_it_was(self) -> None:
        self.assertEqual(self._allowed(sandboxed=False, token='', sent=None), (True, None))

    def test_should_refuse_a_caller_of_the_shared_sidecar_without_its_token(self) -> None:
        self.assertEqual(self._allowed(sandboxed=False, token='s' * 64, sent=None), (False, 401))
        self.assertEqual(self._allowed(sandboxed=False, token='s' * 64, sent='Bearer ' + 's' * 64), (True, None))



class ModelEndpointRefusalTests(SimpleTestCase):
    """Only a sandbox is sent a model endpoint; the shared sidecar has its own credential."""

    def _post(self, *, sandboxed: bool):
        from pathlib import Path

        from services.claude_code.server.config import config
        from services.claude_code.server.handler import ClaudeCodeHandler

        handler = ClaudeCodeHandler.__new__(ClaudeCodeHandler)
        handler.path = '/run'
        handler._send = mock.Mock()
        handler._collected = mock.Mock()
        handler._body = mock.Mock(return_value={
            'prompt': 'hi', 'path': 'p', 'model': {'url': 'http://backend:8000/model-gate', 'token': 't'},
        })
        handler._resolve = mock.Mock(return_value=Path('/workspace/p'))
        handler._is_caller_allowed = mock.Mock(return_value=True)
        with mock.patch.object(config, 'sandboxed', sandboxed):
            handler.do_POST()
        return handler

    def test_should_refuse_a_model_endpoint_on_the_shared_sidecar(self) -> None:
        handler = self._post(sandboxed=False)

        handler._send.assert_called_once_with(400, {'ok': False, 'reason': 'bad_model'})
        handler._collected.assert_not_called()

    def test_should_take_one_in_a_sandbox(self) -> None:
        handler = self._post(sandboxed=True)

        handler._send.assert_not_called()
        self.assertEqual(handler._collected.call_args.args[5].url, 'http://backend:8000/model-gate')
