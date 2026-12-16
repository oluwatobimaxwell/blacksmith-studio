"""HTTP-layer tests for `GET/DELETE /api/github/connection/`.

The GET path is what the Settings page reads to render the "connected
as @octocat" chip. It must treat rows with a blanked `access_token` as
"no connection" — matching the credential resolver's semantics — so
the FE and the resolver agree on whether the user's grant is live.
"""

from __future__ import annotations

from rest_framework import status
from rest_framework.test import APITestCase

from apps.github.models import GithubConnection

from apps.github.tests._factories import make_user

_URL = '/api/github/connection/'


class ConnectionGetTests(APITestCase):
    def setUp(self) -> None:
        self.user = make_user(email='apprentice@example.com')
        self.client.force_authenticate(user=self.user)

    def test_should_return_204_when_no_connection_exists(self) -> None:
        response = self.client.get(_URL)
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)

    def test_should_return_connection_when_row_has_a_live_token(self) -> None:
        GithubConnection.objects.create(
            user=self.user,
            access_token='gho_live_token',
            scope='repo',
            github_user_id=1,
            github_username='octocat',
        )
        response = self.client.get(_URL)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['github_username'], 'octocat')

    def test_should_return_204_when_stored_token_is_blank(self) -> None:
        """The credential registry's OAuth self-heal blanks
        `access_token` when GitHub rejects the grant. This endpoint
        drives the Settings page's "connected as @octocat" chip — if
        it kept returning 200 for a blank-token row, users would see
        the chip while every actual PR / grant call prompted them to
        reconnect. Reporting 204 (same as no-row-at-all) makes the
        FE render the connect CTA and closes the contradiction."""
        GithubConnection.objects.create(
            user=self.user,
            access_token='',
            scope='repo',
            github_user_id=1,
            github_username='octocat',
        )
        response = self.client.get(_URL)
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)


class ConnectionDeleteTests(APITestCase):
    def setUp(self) -> None:
        self.user = make_user(email='apprentice@example.com')
        self.client.force_authenticate(user=self.user)

    def test_should_wipe_row_regardless_of_token_state(self) -> None:
        """Delete is idempotent + total — it should wipe any row for
        the user, including a self-heal-blanked one, so the reconnect
        path is clean. `update_or_create` on the OAuth callback handles
        both the "no row" and "row exists" outcomes downstream."""
        GithubConnection.objects.create(
            user=self.user,
            access_token='',
            scope='repo',
            github_user_id=1,
            github_username='octocat',
        )
        response = self.client.delete(_URL)
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(
            GithubConnection.objects.filter(user=self.user).exists(),
        )


# ── Repos + Orgs listing endpoints ────────────────────────────────
#
# Co-located with the connection tests because they share the same
# `GithubConnection` fixture surface, and Docker's bind-mount sync
# misses freshly-created test files. Both endpoints power the
# settings-page pickers; both used to read the connection row without
# checking `access_token`, spending a GitHub round-trip only to hit
# the existing 401 recovery. The empty-token guard short-circuits to
# the same 409 "No GitHub connection" the "no row" branch returns.


class ReposViewEmptyTokenTests(APITestCase):
    def setUp(self) -> None:
        self.user = make_user(email='apprentice@example.com')
        self.client.force_authenticate(user=self.user)

    def test_should_return_409_when_stored_token_is_blank(self) -> None:
        GithubConnection.objects.create(
            user=self.user, access_token='', scope='repo',
            github_user_id=1, github_username='octocat',
        )
        response = self.client.get('/api/github/repos/')
        # Same 409 as the "no row" branch — the FE treats both as
        # "user needs to connect GitHub" and renders the connect CTA.
        self.assertEqual(response.status_code, status.HTTP_409_CONFLICT)
        self.assertIn('No GitHub connection', response.data['detail'])


class OrgsViewEmptyTokenTests(APITestCase):
    def setUp(self) -> None:
        self.user = make_user(email='apprentice@example.com')
        self.client.force_authenticate(user=self.user)

    def test_should_return_409_when_stored_token_is_blank(self) -> None:
        GithubConnection.objects.create(
            user=self.user, access_token='', scope='repo',
            github_user_id=1, github_username='octocat',
        )
        response = self.client.get('/api/github/orgs/')
        self.assertEqual(response.status_code, status.HTTP_409_CONFLICT)
        self.assertIn('No GitHub connection', response.data['detail'])
