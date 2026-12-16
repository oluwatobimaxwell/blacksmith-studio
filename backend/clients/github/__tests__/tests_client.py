"""Unit tests for `GithubClient.create_branch_from_default`.

We never call the real GitHub API. Each test constructs a
`GithubClient` via `__new__` and injects a `MagicMock` `_gh`, then
configures the mock to either return parsed-data stubs or raise a
`RequestFailed` so the error-translation path executes.
"""

from __future__ import annotations

from types import SimpleNamespace
from unittest.mock import MagicMock, patch

from django.test import SimpleTestCase
from githubkit.exception import RequestError, RequestFailed

from clients.github.client import GithubClient
from clients.github.dtos import (
    CreatedBranch,
    GithubBranchInfo,
    GithubInstallationToken,
    GithubPullRequest,
)
from clients.github.errors import (
    GithubAuthError,
    GithubBranchExistsError,
    GithubClientError,
    GithubEmptyRepoError,
    GithubForbiddenError,
    GithubNotFoundError,
    GithubValidationError,
)


def _failed_response(status: int, message: str = '') -> RequestFailed:
    """Build a `RequestFailed` whose `.response` answers `.status_code`
    and `.json()` — the two attributes `_translate` reads."""
    resp = MagicMock()
    resp.status_code = status
    resp.json.return_value = {'message': message} if message else {}
    return RequestFailed(resp)


def _build_client() -> tuple[GithubClient, MagicMock]:
    """Construct a client without invoking `__init__` (so we don't
    build a real `GitHub` instance) and inject a mock backend."""
    client = GithubClient.__new__(GithubClient)
    client._token = 'test'
    gh = MagicMock()
    client._gh = gh
    return client, gh


def _wrap(parsed) -> SimpleNamespace:
    """githubkit wraps responses; the methods we use read `.parsed_data`."""
    return SimpleNamespace(parsed_data=parsed)


class CreateBranchFromTests(SimpleTestCase):
    def test_returns_created_branch_on_success(self) -> None:
        client, gh = _build_client()
        gh.rest.repos.get.return_value = _wrap(
            SimpleNamespace(default_branch='main'),
        )
        gh.rest.repos.get_branch.return_value = _wrap(
            SimpleNamespace(commit=SimpleNamespace(sha='abc123')),
        )
        gh.rest.git.create_ref.return_value = _wrap(
            SimpleNamespace(
                ref='refs/heads/feat/HSEC-004-x',
                object=SimpleNamespace(sha='abc123'),
            ),
        )

        result = client.create_branch_from(
            'octo/repo', 'feat/HSEC-004-x',
        )

        self.assertEqual(
            result,
            CreatedBranch(
                ref='refs/heads/feat/HSEC-004-x',
                sha='abc123',
                source_branch='main',
            ),
        )

    def test_uses_explicit_from_branch_when_provided(self) -> None:
        client, gh = _build_client()
        gh.rest.repos.get_branch.return_value = _wrap(
            SimpleNamespace(commit=SimpleNamespace(sha='feedface')),
        )
        gh.rest.git.create_ref.return_value = _wrap(
            SimpleNamespace(ref='refs/heads/feat/x', object=None),
        )

        result = client.create_branch_from(
            'octo/repo', 'feat/x', from_branch='develop',
        )

        # No repo lookup needed when from_branch is supplied.
        gh.rest.repos.get.assert_not_called()
        gh.rest.repos.get_branch.assert_called_once_with(
            'octo', 'repo', 'develop',
        )
        gh.rest.git.create_ref.assert_called_once_with(
            'octo', 'repo',
            ref='refs/heads/feat/x',
            sha='feedface',
        )
        self.assertEqual(result.source_branch, 'develop')

    def test_raises_not_found_when_explicit_source_branch_missing(self) -> None:
        client, gh = _build_client()
        gh.rest.repos.get_branch.side_effect = _failed_response(
            404, 'Branch not found',
        )

        with self.assertRaises(GithubNotFoundError) as ctx:
            client.create_branch_from(
                'octo/repo', 'feat/x', from_branch='ghost',
            )

        # Should be a not-found, NOT empty-repo, when the source
        # branch was explicitly chosen.
        self.assertNotIsInstance(ctx.exception, GithubEmptyRepoError)
        self.assertIn('ghost', ctx.exception.message)

    def test_passes_owner_and_name_through_correctly(self) -> None:
        client, gh = _build_client()
        gh.rest.repos.get.return_value = _wrap(
            SimpleNamespace(default_branch='main'),
        )
        gh.rest.repos.get_branch.return_value = _wrap(
            SimpleNamespace(commit=SimpleNamespace(sha='deadbeef')),
        )
        gh.rest.git.create_ref.return_value = _wrap(
            SimpleNamespace(ref='refs/heads/x', object=None),
        )

        client.create_branch_from('octo/repo', 'x')

        gh.rest.repos.get.assert_called_once_with('octo', 'repo')
        gh.rest.repos.get_branch.assert_called_once_with(
            'octo', 'repo', 'main',
        )
        gh.rest.git.create_ref.assert_called_once_with(
            'octo', 'repo',
            ref='refs/heads/x',
            sha='deadbeef',
        )

    def test_translates_branch_already_exists_to_dedicated_error(self) -> None:
        client, gh = _build_client()
        gh.rest.repos.get.return_value = _wrap(
            SimpleNamespace(default_branch='main'),
        )
        gh.rest.repos.get_branch.return_value = _wrap(
            SimpleNamespace(commit=SimpleNamespace(sha='abc123')),
        )
        gh.rest.git.create_ref.side_effect = _failed_response(
            422, 'Reference already exists',
        )

        with self.assertRaises(GithubBranchExistsError) as ctx:
            client.create_branch_from('octo/repo', 'feat/x')

        # Subclass of GithubValidationError — callers that only know
        # about the parent still see the 422 surface honestly.
        self.assertIsInstance(ctx.exception, GithubValidationError)
        self.assertEqual(ctx.exception.status_code, 422)
        self.assertIn('already exists', ctx.exception.message.lower())

    def test_passes_through_other_validation_errors_unchanged(self) -> None:
        client, gh = _build_client()
        gh.rest.repos.get.return_value = _wrap(
            SimpleNamespace(default_branch='main'),
        )
        gh.rest.repos.get_branch.return_value = _wrap(
            SimpleNamespace(commit=SimpleNamespace(sha='abc123')),
        )
        gh.rest.git.create_ref.side_effect = _failed_response(
            422, 'Invalid request',
        )

        with self.assertRaises(GithubValidationError) as ctx:
            client.create_branch_from('octo/repo', 'feat/x')

        # Generic validation error, not the BranchExists subclass.
        self.assertNotIsInstance(ctx.exception, GithubBranchExistsError)
        self.assertEqual(ctx.exception.status_code, 422)

    def test_propagates_not_found_when_repo_lookup_fails(self) -> None:
        client, gh = _build_client()
        gh.rest.repos.get.side_effect = _failed_response(404, 'Not Found')

        with self.assertRaises(GithubNotFoundError):
            client.create_branch_from('ghost/repo', 'feat/x')

        # Should bail before fetching the branch or attempting create.
        gh.rest.repos.get_branch.assert_not_called()
        gh.rest.git.create_ref.assert_not_called()

    def test_propagates_forbidden_when_token_lacks_write(self) -> None:
        client, gh = _build_client()
        gh.rest.repos.get.return_value = _wrap(
            SimpleNamespace(default_branch='main'),
        )
        gh.rest.repos.get_branch.return_value = _wrap(
            SimpleNamespace(commit=SimpleNamespace(sha='abc123')),
        )
        gh.rest.git.create_ref.side_effect = _failed_response(
            403, 'Resource not accessible by integration',
        )

        with self.assertRaises(GithubForbiddenError):
            client.create_branch_from('octo/repo', 'feat/x')

    def test_raises_when_default_branch_is_missing(self) -> None:
        client, gh = _build_client()
        gh.rest.repos.get.return_value = _wrap(
            SimpleNamespace(default_branch=''),
        )

        with self.assertRaises(GithubClientError):
            client.create_branch_from('octo/repo', 'feat/x')

        # No second/third call once we know there's nothing to branch from.
        gh.rest.repos.get_branch.assert_not_called()
        gh.rest.git.create_ref.assert_not_called()

    def test_raises_empty_repo_when_branch_has_no_commit(self) -> None:
        client, gh = _build_client()
        gh.rest.repos.get.return_value = _wrap(
            SimpleNamespace(default_branch='main'),
        )
        gh.rest.repos.get_branch.return_value = _wrap(
            SimpleNamespace(commit=SimpleNamespace(sha='')),
        )

        with self.assertRaises(GithubEmptyRepoError) as ctx:
            client.create_branch_from('octo/repo', 'feat/x')

        self.assertIn('no commits', str(ctx.exception))
        gh.rest.git.create_ref.assert_not_called()

    def test_raises_empty_repo_when_get_branch_returns_404(self) -> None:
        client, gh = _build_client()
        gh.rest.repos.get.return_value = _wrap(
            SimpleNamespace(default_branch='main'),
        )
        gh.rest.repos.get_branch.side_effect = _failed_response(
            404, 'Not Found',
        )

        with self.assertRaises(GithubEmptyRepoError):
            client.create_branch_from('octo/repo', 'feat/x')
        gh.rest.git.create_ref.assert_not_called()

    def test_raises_empty_repo_on_409_with_empty_message(self) -> None:
        client, gh = _build_client()
        gh.rest.repos.get.return_value = _wrap(
            SimpleNamespace(default_branch='main'),
        )
        gh.rest.repos.get_branch.side_effect = _failed_response(
            409, 'Git Repository is empty.',
        )

        with self.assertRaises(GithubEmptyRepoError):
            client.create_branch_from('octo/repo', 'feat/x')
        gh.rest.git.create_ref.assert_not_called()

    def test_falls_back_to_base_sha_when_response_omits_object(self) -> None:
        """GitHub's create_ref response includes the ref's object;
        defensively fall back to the base SHA if it's absent so the
        returned DTO is still honest."""
        client, gh = _build_client()
        gh.rest.repos.get.return_value = _wrap(
            SimpleNamespace(default_branch='main'),
        )
        gh.rest.repos.get_branch.return_value = _wrap(
            SimpleNamespace(commit=SimpleNamespace(sha='abc123')),
        )
        gh.rest.git.create_ref.return_value = _wrap(
            SimpleNamespace(ref='refs/heads/x'),  # no `object`
        )

        result = client.create_branch_from('octo/repo', 'x')

        self.assertEqual(result.sha, 'abc123')

    def test_rejects_bad_repo_full_name(self) -> None:
        client, _ = _build_client()

        with self.assertRaises(GithubClientError):
            client.create_branch_from('nopeslash', 'feat/x')


class ListBranchesTests(SimpleTestCase):
    def test_returns_default_first_then_alphabetical(self) -> None:
        client, gh = _build_client()
        gh.rest.repos.get.return_value = _wrap(
            SimpleNamespace(default_branch='main'),
        )
        gh.rest.repos.list_branches.return_value = _wrap([
            SimpleNamespace(
                name='zebra',
                commit=SimpleNamespace(sha='zzz'),
                protected=False,
            ),
            SimpleNamespace(
                name='main',
                commit=SimpleNamespace(sha='mmm'),
                protected=True,
            ),
            SimpleNamespace(
                name='dev',
                commit=SimpleNamespace(sha='ddd'),
                protected=False,
            ),
        ])

        result = client.list_branches('octo/repo')

        self.assertEqual(
            [b.name for b in result],
            ['main', 'dev', 'zebra'],
        )
        self.assertTrue(result[0].is_default)
        self.assertTrue(result[0].is_protected)
        self.assertFalse(result[1].is_default)
        self.assertEqual(result[1].commit_sha, 'ddd')

    def test_paginates_when_more_than_100_branches(self) -> None:
        client, gh = _build_client()
        gh.rest.repos.get.return_value = _wrap(
            SimpleNamespace(default_branch='main'),
        )
        first_page = [
            SimpleNamespace(
                name=f'b{i:03d}',
                commit=SimpleNamespace(sha=f's{i}'),
                protected=False,
            )
            for i in range(100)
        ]
        second_page = [
            SimpleNamespace(
                name='main',
                commit=SimpleNamespace(sha='mmm'),
                protected=False,
            ),
        ]
        gh.rest.repos.list_branches.side_effect = [
            _wrap(first_page),
            _wrap(second_page),
        ]

        result = client.list_branches('octo/repo')

        self.assertEqual(len(result), 101)
        self.assertEqual(result[0].name, 'main')
        self.assertEqual(gh.rest.repos.list_branches.call_count, 2)

    def test_returns_empty_list_for_repo_with_no_branches(self) -> None:
        client, gh = _build_client()
        gh.rest.repos.get.return_value = _wrap(
            SimpleNamespace(default_branch='main'),
        )
        gh.rest.repos.list_branches.return_value = _wrap([])

        result = client.list_branches('octo/repo')
        self.assertEqual(result, [])

    def test_constructs_typed_branch_info(self) -> None:
        client, gh = _build_client()
        gh.rest.repos.get.return_value = _wrap(
            SimpleNamespace(default_branch='main'),
        )
        gh.rest.repos.list_branches.return_value = _wrap([
            SimpleNamespace(
                name='main',
                commit=SimpleNamespace(sha='abc'),
                protected=True,
            ),
        ])

        [info] = client.list_branches('octo/repo')
        self.assertIsInstance(info, GithubBranchInfo)
        self.assertEqual(info.name, 'main')
        self.assertEqual(info.commit_sha, 'abc')
        self.assertTrue(info.is_default)
        self.assertTrue(info.is_protected)


class CreatePullRequestTests(SimpleTestCase):
    def _pr_namespace(self, **overrides):
        defaults = {
            'number': 42,
            'html_url': 'https://github.com/octo/repo/pull/42',
            'title': 'Add feature',
            'state': 'open',
            'merged': False,
            'draft': False,
            'head': SimpleNamespace(ref='feat/x'),
            'base': SimpleNamespace(ref='main'),
            'merged_at': None,
            'closed_at': None,
            'updated_at': '2026-06-05T10:00:00Z',
        }
        defaults.update(overrides)
        return SimpleNamespace(**defaults)

    def test_returns_typed_pull_request_on_success(self) -> None:
        client, gh = _build_client()
        gh.rest.pulls.create.return_value = _wrap(self._pr_namespace())

        result = client.create_pull_request(
            'octo/repo',
            head='feat/x',
            base='main',
            title='Add feature',
        )

        self.assertIsInstance(result, GithubPullRequest)
        self.assertEqual(result.number, 42)
        self.assertEqual(result.url, 'https://github.com/octo/repo/pull/42')
        self.assertEqual(result.title, 'Add feature')
        self.assertEqual(result.state, 'open')
        self.assertFalse(result.merged)
        self.assertEqual(result.head_ref, 'feat/x')
        self.assertEqual(result.base_ref, 'main')

    def test_passes_payload_to_githubkit(self) -> None:
        client, gh = _build_client()
        gh.rest.pulls.create.return_value = _wrap(self._pr_namespace())

        client.create_pull_request(
            'octo/repo',
            head='feat/x',
            base='develop',
            title='t',
            body='b',
            draft=True,
        )

        gh.rest.pulls.create.assert_called_once_with(
            'octo', 'repo',
            title='t', head='feat/x', base='develop', body='b', draft=True,
        )

    def test_propagates_validation_error(self) -> None:
        client, gh = _build_client()
        gh.rest.pulls.create.side_effect = _failed_response(
            422, 'A pull request already exists for feat/x.',
        )

        with self.assertRaises(GithubValidationError) as ctx:
            client.create_pull_request(
                'octo/repo', head='feat/x', base='main', title='t',
            )
        self.assertEqual(ctx.exception.status_code, 422)
        self.assertIn('already exists', ctx.exception.message.lower())


class GetPullRequestTests(SimpleTestCase):
    def test_returns_merged_state_when_pr_was_merged(self) -> None:
        client, gh = _build_client()
        gh.rest.pulls.get.return_value = _wrap(SimpleNamespace(
            number=7,
            html_url='https://github.com/octo/repo/pull/7',
            title='Done',
            state='closed',
            merged=True,
            draft=False,
            head=SimpleNamespace(ref='feat/x'),
            base=SimpleNamespace(ref='main'),
            merged_at='2026-06-04T10:00:00Z',
            closed_at='2026-06-04T10:00:00Z',
            updated_at='2026-06-04T10:00:00Z',
        ))

        result = client.get_pull_request('octo/repo', 7)

        self.assertEqual(result.state, 'closed')
        self.assertTrue(result.merged)
        self.assertEqual(result.merged_at, '2026-06-04T10:00:00Z')
        gh.rest.pulls.get.assert_called_once_with('octo', 'repo', 7)

    def test_propagates_not_found(self) -> None:
        client, gh = _build_client()
        gh.rest.pulls.get.side_effect = _failed_response(404, 'Not Found')

        with self.assertRaises(GithubNotFoundError):
            client.get_pull_request('octo/repo', 999)


class ExtractMessageTests(SimpleTestCase):
    """`_extract_message` is what every translated error carries — the
    PR-create flow especially returns a generic outer "Validation
    Failed" with the real reason inside `errors[]`."""

    def _resp(self, body: object) -> object:
        resp = MagicMock()
        resp.json.return_value = body
        return resp

    def test_appends_sub_reasons_when_errors_array_present(self) -> None:
        msg = GithubClient._extract_message(self._resp({
            'message': 'Validation Failed',
            'errors': [
                {
                    'resource': 'PullRequest',
                    'code': 'custom',
                    'message': 'A pull request already exists for octo:feat/x.',
                },
            ],
        }))
        self.assertEqual(
            msg,
            'Validation Failed: A pull request already exists for octo:feat/x.',
        )

    def test_joins_multiple_errors(self) -> None:
        msg = GithubClient._extract_message(self._resp({
            'message': 'Validation Failed',
            'errors': [
                {'message': 'No commits between main and feat/x.'},
                {'message': 'Title is too long.'},
            ],
        }))
        assert msg is not None
        self.assertIn('No commits between main and feat/x.', msg)
        self.assertIn('Title is too long.', msg)

    def test_falls_back_to_code_when_error_has_no_message(self) -> None:
        msg = GithubClient._extract_message(self._resp({
            'message': 'Validation Failed',
            'errors': [{'resource': 'PullRequest', 'code': 'unprocessable'}],
        }))
        self.assertEqual(msg, 'Validation Failed: unprocessable')

    def test_returns_only_outer_when_no_errors_array(self) -> None:
        msg = GithubClient._extract_message(self._resp({
            'message': 'Not Found',
        }))
        self.assertEqual(msg, 'Not Found')

    def test_returns_none_for_non_dict_body(self) -> None:
        self.assertIsNone(GithubClient._extract_message(self._resp([])))

    def test_deduplicates_repeated_sub_reasons(self) -> None:
        msg = GithubClient._extract_message(self._resp({
            'message': 'Validation Failed',
            'errors': [
                {'message': 'No commits between main and feat/x.'},
                {'message': 'No commits between main and feat/x.'},
            ],
        }))
        self.assertEqual(
            msg,
            'Validation Failed: No commits between main and feat/x.',
        )


class CallErrorTranslationTests(SimpleTestCase):
    """`_call()` translates githubkit failures to domain errors."""

    def test_request_failed_404_becomes_not_found(self) -> None:
        client, _ = _build_client()
        def boom():
            raise _failed_response(404, 'Not Found')
        with self.assertRaises(GithubNotFoundError):
            client._call(boom)

    def test_request_error_wrapping_404_becomes_auth_error(self) -> None:
        # Mimics what githubkit raises when the App-installation auth
        # flow fails to mint a token because the installation is gone
        # — the `RequestFailed(404)` from the access-token endpoint
        # gets re-wrapped as a `RequestError` higher up.
        client, _ = _build_client()
        cause = _failed_response(404, 'Not Found')
        def boom():
            raise RequestError(cause) from cause
        with self.assertRaises(GithubAuthError):
            client._call(boom)

    def test_request_error_without_request_failed_cause_becomes_client_error(self) -> None:
        client, _ = _build_client()
        def boom():
            raise RequestError(RuntimeError('boom'))
        with self.assertRaises(GithubClientError):
            client._call(boom)


class MintScopedInstallationTokenTests(SimpleTestCase):
    """`mint_scoped_installation_token` — the broker's mint path.

    The narrowing kwargs (`repository_ids`, `permissions`) are what
    makes the token weaker than the App's full grant, so the test
    inspects what's actually sent to githubkit.
    """

    def _stub_app_client(self, *, token: str, expires_at: str) -> MagicMock:
        """Build a fake `GithubClient.as_app()` whose `_gh` returns the
        installation-token shape `mint_scoped_installation_token` reads.
        """
        app_client, gh = _build_client()
        gh.rest.apps.create_installation_access_token.return_value = (
            _wrap(SimpleNamespace(token=token, expires_at=expires_at))
        )
        return app_client

    def test_returns_typed_token_and_expiry(self) -> None:
        stub = self._stub_app_client(
            token='ghs_xyz', expires_at='2026-06-30T14:32:00Z',
        )
        with patch.object(GithubClient, 'as_app', return_value=stub):
            result = GithubClient.mint_scoped_installation_token(installation_id=42)

        self.assertIsInstance(result, GithubInstallationToken)
        self.assertEqual(result.token, 'ghs_xyz')
        self.assertEqual(result.expires_at, '2026-06-30T14:32:00Z')

    def test_passes_narrowing_args_through_to_githubkit(self) -> None:
        # If these don't reach `create_installation_access_token`, the
        # returned token isn't actually narrowed — and the defence-in-
        # depth argument for the broker collapses.
        stub = self._stub_app_client(
            token='ghs_xyz', expires_at='2026-06-30T14:32:00Z',
        )
        with patch.object(GithubClient, 'as_app', return_value=stub):
            GithubClient.mint_scoped_installation_token(
                installation_id=42,
                repository_ids=[7],
                permissions={'pull_requests': 'write', 'contents': 'read'},
            )

        kwargs = (
            stub._gh.rest.apps.create_installation_access_token
            .call_args.kwargs
        )
        self.assertEqual(kwargs['installation_id'], 42)
        self.assertEqual(kwargs['repository_ids'], [7])
        self.assertEqual(kwargs['permissions'], {
            'pull_requests': 'write', 'contents': 'read',
        })

    def test_omits_narrowing_args_when_not_supplied(self) -> None:
        # Don't send `repository_ids: None` — GitHub would reject the
        # body. Absence and None mean different things at the wire.
        stub = self._stub_app_client(
            token='ghs_xyz', expires_at='2026-06-30T14:32:00Z',
        )
        with patch.object(GithubClient, 'as_app', return_value=stub):
            GithubClient.mint_scoped_installation_token(installation_id=42)

        kwargs = (
            stub._gh.rest.apps.create_installation_access_token
            .call_args.kwargs
        )
        self.assertNotIn('repository_ids', kwargs)
        self.assertNotIn('permissions', kwargs)


class TimeoutTests(SimpleTestCase):
    def test_should_give_up_on_a_github_that_hangs(self) -> None:
        from clients.github.client import TIMEOUT

        client = GithubClient('token')

        self.assertEqual(client._gh.config.timeout, TIMEOUT)
        self.assertIsNotNone(TIMEOUT.read)
        self.assertIsNotNone(TIMEOUT.connect)


class GetContentsTests(SimpleTestCase):
    def test_encodes_the_path_and_reads_a_file(self) -> None:
        client, gh = _build_client()
        gh.request.return_value = SimpleNamespace(json=lambda: {'type': 'file', 'size': 3, 'encoding': 'base64', 'content': 'YWJj\n'})

        contents = client.get_contents('acme/shop', '/docs/read me#1.md', 'feat/x')

        self.assertEqual(gh.request.call_args.args[1], '/repos/acme/shop/contents/docs/read%20me%231.md')
        self.assertEqual((contents.is_file, contents.data), (True, b'abc'))

    def test_answers_an_empty_file_with_empty_bytes_and_a_big_one_with_none(self) -> None:
        client, gh = _build_client()
        gh.request.return_value = SimpleNamespace(json=lambda: {'type': 'file', 'size': 0, 'encoding': 'base64', 'content': ''})
        self.assertEqual(client.get_contents('acme/shop', 'empty.txt', 'main').data, b'')

        gh.request.return_value = SimpleNamespace(json=lambda: {'type': 'file', 'size': 2_000_000, 'encoding': 'none', 'content': ''})
        self.assertIsNone(client.get_contents('acme/shop', 'big.bin', 'main').data)

    def test_says_a_symlink_is_not_a_file(self) -> None:
        client, gh = _build_client()
        gh.request.return_value = SimpleNamespace(json=lambda: {'type': 'symlink', 'target': '../x'})

        self.assertFalse(client.get_contents('acme/shop', 'link', 'main').is_file)

    def test_answers_none_for_nothing_there(self) -> None:
        client, gh = _build_client()
        gh.request.side_effect = _failed_response(404)

        self.assertIsNone(client.get_contents('acme/shop', 'gone.py', 'main'))


class BranchExistsTests(SimpleTestCase):
    def test_answers_whether_the_branch_is_there(self) -> None:
        client, gh = _build_client()
        self.assertTrue(client.branch_exists('acme/shop', 'feat/x'))
        self.assertEqual(gh.request.call_args.args[1], '/repos/acme/shop/branches/feat%2Fx')

        gh.request.side_effect = _failed_response(404)
        self.assertFalse(client.branch_exists('acme/shop', 'feat/x'))
