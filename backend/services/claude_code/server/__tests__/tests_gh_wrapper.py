"""`gh` in a sandbox: a fresh token on every run, renewed and run again when GitHub refuses it, three times in all,
then a plain request for the developer to reconnect."""

from __future__ import annotations

import io
import tempfile
import urllib.error
from importlib.machinery import SourceFileLoader
from importlib.util import module_from_spec, spec_from_loader
from pathlib import Path
from types import SimpleNamespace
from unittest import mock

from django.test import SimpleTestCase

WRAPPER = Path(__file__).resolve().parents[2] / 'bin' / 'gh'


def load():
    loader = SourceFileLoader('gh_wrapper', str(WRAPPER))
    module = module_from_spec(spec_from_loader('gh_wrapper', loader))
    loader.exec_module(module)
    return module


def answer(text: str):
    response = mock.MagicMock()
    response.__enter__.return_value.read.return_value = text.encode()
    return response


def refused(code: int, text: str):
    return urllib.error.HTTPError('http://gate/x', code, 'no', {}, io.BytesIO(text.encode()))


class GhWrapperTests(SimpleTestCase):
    def setUp(self) -> None:
        self.gh = load()
        self.home = tempfile.TemporaryDirectory()
        self.addCleanup(self.home.cleanup)
        self.gh.ADDRESS = Path(self.home.name) / 'tools-address'
        self.gh.ADDRESS.write_text('http://backend:8000/git-gate/grant/agent')
        self.stderr = io.StringIO()

    def run_gh(self, tokens, results):
        """Runs the wrapper with these token answers and `gh` outcomes; the exit code, the tokens `gh` was given,
        and the addresses asked."""
        given, asked = [], []

        def fetch(url, timeout):
            asked.append(url)
            reply = tokens.pop(0)
            if isinstance(reply, Exception):
                raise reply
            return answer(reply)

        def run(argv, input, stderr, env):
            given.append(env['GH_TOKEN'])
            code, err = results.pop(0)
            return SimpleNamespace(returncode=code, stderr=err.encode())

        with mock.patch.object(self.gh.urllib.request, 'urlopen', side_effect=fetch), \
                mock.patch.object(self.gh.subprocess, 'run', side_effect=run), \
                mock.patch.object(self.gh.sys, 'argv', ['gh', 'pr', 'create']), \
                mock.patch.object(self.gh.sys, 'stderr', self.stderr), \
                self.assertRaises(SystemExit) as ended:
            self.gh.main()
        return ended.exception.code, given, asked

    def said(self) -> str:
        return self.stderr.getvalue()

    def test_should_run_gh_with_a_token_fetched_for_this_run(self) -> None:
        code, given, asked = self.run_gh(['ghu_a'], [(0, '')])

        self.assertEqual((code, given), (0, ['ghu_a']))
        self.assertEqual(asked, ['http://backend:8000/git-gate/grant/agent/github-token'])

    def test_should_renew_and_run_again_when_github_refuses_the_token(self) -> None:
        code, given, asked = self.run_gh(['ghu_old', 'ghu_new'], [(1, 'HTTP 401: Bad credentials'), (0, '')])

        self.assertEqual((code, given), (0, ['ghu_old', 'ghu_new']))
        self.assertTrue(asked[1].endswith('/github-token?renew=1'))

    def test_should_ask_for_the_developer_after_three_refusals(self) -> None:
        code, given, _ = self.run_gh(['a', 'b', 'c'], [(1, 'HTTP 401'), (1, 'HTTP 401'), (1, 'HTTP 401')])

        self.assertEqual((code, len(given)), (4, 3))
        self.assertIn('Ask the developer to reconnect GitHub', self.said())

    def test_should_stop_at_once_when_the_developers_access_is_gone(self) -> None:
        code, given, _ = self.run_gh([refused(409, 'Ask them to reconnect GitHub in Blacksmith.')], [])

        self.assertEqual((code, given), (4, []))
        self.assertEqual(self.said(), 'Ask them to reconnect GitHub in Blacksmith.\n')

    def test_should_leave_a_failure_that_is_not_githubs_refusal_to_gh(self) -> None:
        code, given, _ = self.run_gh(['ghu_a'], [(1, 'no pull requests found for branch')])

        self.assertEqual((code, given), (1, ['ghu_a']))

    def test_should_hold_stdin_only_for_a_command_that_reads_it(self) -> None:
        self.assertTrue(self.gh.reads_stdin(['pr', 'create', '--body-file', '-']))
        self.assertTrue(self.gh.reads_stdin(['api', 'x', '-F', 'body=@-']))
        self.assertFalse(self.gh.reads_stdin(['pr', 'view']))
