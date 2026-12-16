"""GitHub OAuth — redirect URI override + allow-list.

The org-admin app initiates GitHub connect from its own origin
(different from the apprentice user app's). To keep JWT lookup
correct and the postMessage round-trip same-origin, each app passes
its own callback URL when minting the authorize URL. The backend
validates the override against `GITHUB_REDIRECT_URIS` before
forwarding to GitHub.
"""

from __future__ import annotations

from unittest import mock

from django.test import SimpleTestCase, override_settings

from apps.github.services import GithubOAuthError, GithubOAuthService

_BASE_SETTINGS = {
    'GITHUB_CLIENT_ID': 'cid',
    'GITHUB_CLIENT_SECRET': 'csec',
    'GITHUB_REDIRECT_URI': 'http://user.app/auth/github/callback',
    'GITHUB_REDIRECT_URIS': [
        'http://user.app/auth/github/callback',
        'http://org.app/auth/github/callback',
    ],
}


@override_settings(**_BASE_SETTINGS)
class ResolveRedirectUriAllowListTests(SimpleTestCase):
    def test_should_fall_back_to_default_when_requested_is_empty(self) -> None:
        result = GithubOAuthService._resolve_redirect_uri(None)
        self.assertEqual(result, 'http://user.app/auth/github/callback')

    def test_should_accept_a_listed_alternate_uri(self) -> None:
        result = GithubOAuthService._resolve_redirect_uri(
            'http://org.app/auth/github/callback',
        )
        self.assertEqual(result, 'http://org.app/auth/github/callback')

    def test_should_reject_an_unlisted_uri(self) -> None:
        with self.assertRaises(GithubOAuthError) as ctx:
            GithubOAuthService._resolve_redirect_uri(
                'http://attacker.example/callback',
            )
        self.assertIn('allow-list', str(ctx.exception).lower())


class ResolveRedirectUriRuntimeFallbackTests(SimpleTestCase):
    @override_settings(
        GITHUB_CLIENT_ID='cid',
        GITHUB_CLIENT_SECRET='csec',
        GITHUB_REDIRECT_URI='http://user.app/auth/github/callback',
        GITHUB_REDIRECT_URIS=[
            'http://org.app/auth/github/callback',
            # default deliberately missing
        ],
    )
    def test_should_append_default_to_list_at_runtime(self) -> None:
        # Backward-compat — deployments that set the default URI but
        # forget to include it in the plural allow-list still work.
        result = GithubOAuthService._resolve_redirect_uri(
            'http://user.app/auth/github/callback',
        )
        self.assertEqual(result, 'http://user.app/auth/github/callback')


@override_settings(**_BASE_SETTINGS)
class ExchangeRefusalTests(SimpleTestCase):
    """What a refused token exchange says to the person who caused it.

    A code is single-use and lives ten minutes, so `bad_verification_code`
    is the refusal they meet — most often a callback page that asked
    twice, sometimes an authorize screen left sitting. GitHub's own
    wording for it names a parameter nobody outside the OAuth service
    has seen.
    """

    def _exchange(self, payload):
        with mock.patch(
            'apps.github.services.oauth.requests.post',
        ) as post:
            post.return_value.ok = True
            post.return_value.json.return_value = payload
            with self.assertRaises(GithubOAuthError) as caught:
                GithubOAuthService.exchange_code('abc')
        return str(caught.exception)

    def test_should_say_what_a_spent_code_means(self) -> None:
        message = self._exchange({
            'error': 'bad_verification_code',
            'error_description': 'The code passed is incorrect or expired.',
        })

        self.assertNotIn('code passed', message)
        self.assertIn('Connect again', message)

    def test_should_pass_on_anything_else_github_says(self) -> None:
        # The rest are ours to fix rather than theirs, and GitHub's
        # own sentence is the one thing that says which.
        message = self._exchange({
            'error': 'incorrect_client_credentials',
            'error_description': 'The client_id and/or client_secret '
                                 'passed are incorrect.',
        })

        self.assertIn('client_id', message)
