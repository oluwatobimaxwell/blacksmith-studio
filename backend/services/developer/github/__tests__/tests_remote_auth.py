import base64
import subprocess
import tempfile
from pathlib import Path

from django.test import SimpleTestCase

from services.developer.github.remote_auth import RemoteAuth
from services.developer.github.repository import Repository

TOKEN_URL = 'https://x-access-token:s3cret@github.com/acme/atlas.git'


class RemoteAuthTests(SimpleTestCase):
    def test_should_keep_the_credential_out_of_the_address(self) -> None:
        remote = RemoteAuth.split(TOKEN_URL)

        self.assertEqual(remote.url, 'https://github.com/acme/atlas.git')
        self.assertNotIn('s3cret', remote.url)

    def test_should_hand_the_credential_to_that_host_only(self) -> None:
        remote = RemoteAuth.split(TOKEN_URL)
        expected = base64.b64encode(b'x-access-token:s3cret').decode()

        self.assertEqual(remote.env['GIT_CONFIG_KEY_0'], 'http.https://github.com/.extraHeader')
        self.assertEqual(remote.env['GIT_CONFIG_VALUE_0'], f'Authorization: Basic {expected}')

    def test_should_leave_a_url_with_no_credential_alone(self) -> None:
        remote = RemoteAuth.split('/workspace/p-1')

        self.assertEqual((remote.url, remote.env), ('/workspace/p-1', {}))


class ForgetCredentialTests(SimpleTestCase):
    def _repo_with_origin(self, base: str, url: str) -> Repository:
        path = Path(base) / 'p-1'
        subprocess.run(['git', 'init', '-q', str(path)], check=True)
        subprocess.run(['git', '-C', str(path), 'remote', 'add', 'origin', url], check=True)
        return Repository(path)

    def _origin(self, repo: Repository) -> str:
        return subprocess.run(
            ['git', '-C', str(repo.path), 'config', '--get', 'remote.origin.url'],
            check=True, capture_output=True, text=True,
        ).stdout.strip()

    def test_should_take_the_token_out_of_an_old_checkout(self) -> None:
        with tempfile.TemporaryDirectory() as base:
            repo = self._repo_with_origin(base, TOKEN_URL)

            self.assertTrue(repo.forget_credential())
            self.assertEqual(self._origin(repo), 'https://github.com/acme/atlas.git')

    def test_should_leave_a_clean_checkout_as_it_is(self) -> None:
        with tempfile.TemporaryDirectory() as base:
            repo = self._repo_with_origin(base, 'https://github.com/acme/atlas.git')

            self.assertFalse(repo.forget_credential())


class NetworkCommandsTests(SimpleTestCase):
    def _calls(self, act) -> list:
        from unittest.mock import patch

        with patch.object(Repository, '_git') as git, patch.object(Repository, '_run') as run:
            run.return_value.returncode = 0
            # A real directory: `clone` makes the checkout's parent, and
            # `/workspace` is not writable outside a sandbox.
            with tempfile.TemporaryDirectory() as base:
                act(Repository(Path(base) / 'p-1'))
        return [(call.args, call.kwargs.get('env')) for call in git.call_args_list] + [
            (tuple(call.args[0]), call.kwargs.get('env')) for call in run.call_args_list
        ]

    def test_should_store_origin_without_the_token_on_refresh(self) -> None:
        calls = self._calls(lambda repo: repo.refresh(TOKEN_URL))

        stored = [args for args, _ in calls if args[:2] == ('remote', 'set-url')]
        fetched = [env for args, env in calls if args[:1] == ('fetch',)]
        self.assertEqual(stored, [('remote', 'set-url', 'origin', 'https://github.com/acme/atlas.git')])
        self.assertIn('GIT_CONFIG_VALUE_0', fetched[0])

    def test_should_keep_the_token_off_every_command_line(self) -> None:
        calls = self._calls(lambda repo: (
            repo.clone(TOKEN_URL), repo.fetch_branch(TOKEN_URL, 'feat/x'), repo.push(TOKEN_URL, 'feat/x'),
        ))

        self.assertTrue(calls)
        for args, _ in calls:
            self.assertNotIn('s3cret', ' '.join(args))
