"""Renewing the GitHub App user token.

App user tokens last eight hours. Before renewal existed, that expiry
reached the apprentice as "Can't reach your GitHub" twice a working
day, and the credential layer's 401 handler blanked the grant — so an
ordinary expiry was indistinguishable from a revoked account.
"""

from __future__ import annotations

from datetime import timedelta
from unittest.mock import patch

from django.test import TestCase
from django.utils import timezone

from apps.github.credentials.providers import UserOAuthProvider
from apps.github.credentials.types import PreflightResult
from apps.github.models import GithubConnection
from apps.github.services import (
    AccessTokenResult,
    GithubConnectionTokenService,
    GithubOAuthError,
    TokenRefreshFailed,
)
from apps.projects.models import Project
from apps.users.models import CustomUser


def _renewed(access='ghu_fresh', refresh='ghr_next') -> AccessTokenResult:
    return AccessTokenResult(
        access_token=access,
        scope='',
        token_type='bearer',
        refresh_token=refresh,
        expires_in=28800,
        refresh_token_expires_in=15811200,
    )


class GithubConnectionTokenServiceTests(TestCase):
    def setUp(self) -> None:
        self.user = CustomUser.objects.create_user(
            email='apprentice@example.com', password='hunter22',
        )
        self.connection = GithubConnection.objects.create(
            user=self.user,
            access_token='ghu_stale',
            refresh_token='ghr_current',
            expires_at=timezone.now() - timedelta(minutes=1),
            refresh_token_expires_at=timezone.now() + timedelta(days=180),
            github_user_id=1,
            github_username='octocat',
        )
        self.service = GithubConnectionTokenService()

    def test_should_renew_a_token_that_has_aged_out(self) -> None:
        with patch(
            'apps.github.services.connection_tokens.GithubOAuthService.refresh',
            return_value=_renewed(),
        ) as refresh:
            token = self.service.fresh_token(self.connection)

        refresh.assert_called_once_with('ghr_current')
        self.assertEqual(token, 'ghu_fresh')
        self.connection.refresh_from_db()
        self.assertEqual(self.connection.access_token, 'ghu_fresh')
        self.assertGreater(self.connection.expires_at, timezone.now())

    def test_should_take_the_token_another_renewal_just_got_rather_than_renew_again(self) -> None:
        # Two callers found the token expiring at once. The first renewed
        # it; the second, still holding the stale copy, must not spend the
        # refresh token the first already rotated away, which GitHub would
        # refuse, and which used to wipe the grant.
        GithubConnection.objects.filter(pk=self.connection.pk).update(
            access_token='ghu_renewed_elsewhere',
            refresh_token='ghr_rotated',
            expires_at=timezone.now() + timedelta(hours=8),
        )

        with patch('apps.github.services.connection_tokens.GithubOAuthService.refresh') as refresh:
            token = self.service.refresh(self.connection)

        refresh.assert_not_called()
        self.assertEqual(token, 'ghu_renewed_elsewhere')
        self.assertEqual(self.connection.refresh_token, 'ghr_rotated')

    def test_should_store_the_rotated_refresh_token(self) -> None:
        # GitHub rotates the refresh token on every renewal. Keeping the
        # old one would make the *next* renewal fail, turning this into
        # a once-per-connection fix rather than a permanent one.
        with patch(
            'apps.github.services.connection_tokens.GithubOAuthService.refresh',
            return_value=_renewed(),
        ):
            self.service.fresh_token(self.connection)

        self.connection.refresh_from_db()
        self.assertEqual(self.connection.refresh_token, 'ghr_next')

    def test_should_leave_a_live_token_alone(self) -> None:
        self.connection.expires_at = timezone.now() + timedelta(hours=4)
        self.connection.save(update_fields=['expires_at'])

        with patch(
            'apps.github.services.connection_tokens.GithubOAuthService.refresh',
        ) as refresh:
            token = self.service.fresh_token(self.connection)

        refresh.assert_not_called()
        self.assertEqual(token, 'ghu_stale')

    def test_should_renew_a_token_that_is_about_to_expire(self) -> None:
        # A token with seconds left passes a naive check and then 401s
        # in flight, so the margin is the point.
        self.connection.expires_at = timezone.now() + timedelta(seconds=5)
        self.connection.save(update_fields=['expires_at'])

        with patch(
            'apps.github.services.connection_tokens.GithubOAuthService.refresh',
            return_value=_renewed(),
        ) as refresh:
            self.service.fresh_token(self.connection)

        refresh.assert_called_once()

    def test_should_treat_a_null_expiry_as_non_expiring(self) -> None:
        # An App with token expiry switched off issues a token that
        # never dies and no refresh token to renew it with.
        self.connection.expires_at = None
        self.connection.refresh_token = ''
        self.connection.save(update_fields=['expires_at', 'refresh_token'])

        with patch(
            'apps.github.services.connection_tokens.GithubOAuthService.refresh',
        ) as refresh:
            token = self.service.fresh_token(self.connection)

        refresh.assert_not_called()
        self.assertEqual(token, 'ghu_stale')

    def test_should_refuse_to_renew_past_the_refresh_window(self) -> None:
        self.connection.refresh_token_expires_at = (
            timezone.now() - timedelta(days=1)
        )
        self.connection.save(update_fields=['refresh_token_expires_at'])

        with self.assertRaises(TokenRefreshFailed):
            self.service.refresh(self.connection)

    def test_should_survive_a_refresh_outage(self) -> None:
        # A refresh that cannot be reached is not worse than having no
        # renewal at all — the stored token still gets its try, and the
        # 401 path stays the authority on a dead grant.
        with patch(
            'apps.github.services.connection_tokens.GithubOAuthService.refresh',
            side_effect=GithubOAuthError('bad gateway'),
        ):
            token = self.service.fresh_token(self.connection)

        self.assertEqual(token, 'ghu_stale')


class UserOAuthProviderRenewalTests(TestCase):
    def setUp(self) -> None:
        self.user = CustomUser.objects.create_user(
            email='apprentice@example.com', password='hunter22',
        )
        self.project = Project.objects.create(
            user=self.user, name='Harbour', repo_full_name='octo/harbour',
        )
        self.connection = GithubConnection.objects.create(
            user=self.user,
            access_token='ghu_stale',
            refresh_token='ghr_current',
            expires_at=timezone.now() - timedelta(minutes=1),
            refresh_token_expires_at=timezone.now() + timedelta(days=180),
            github_user_id=1,
            github_username='octocat',
        )
        self.provider = UserOAuthProvider()

    def _fail_401(self) -> None:
        self.provider.on_preflight_failure(
            project=self.project,
            actor=self.user,
            credential=None,
            result=PreflightResult.failed(
                status_code=401, message='Bad credentials',
            ),
        )

    def test_should_mint_a_renewed_token(self) -> None:
        with patch(
            'apps.github.services.connection_tokens.GithubOAuthService.refresh',
            return_value=_renewed(),
        ):
            credential = self.provider.mint(
                project=self.project, actor=self.user,
            )

        self.assertEqual(credential.token, 'ghu_fresh')
        self.assertIsNotNone(credential.expires_at)

    def test_should_renew_rather_than_drop_the_grant_on_a_401(self) -> None:
        # The whole point: an expiry must stop reading as a revoked
        # account.
        with patch(
            'apps.github.services.connection_tokens.GithubOAuthService.refresh',
            return_value=_renewed(),
        ):
            self._fail_401()

        self.connection.refresh_from_db()
        self.assertEqual(self.connection.access_token, 'ghu_fresh')

    def test_should_drop_the_grant_when_renewal_is_refused(self) -> None:
        # A refresh token GitHub rejects means the grant really is gone,
        # and the reconnect prompt is the honest answer.
        with patch(
            'apps.github.services.connection_tokens.GithubOAuthService.refresh',
            side_effect=GithubOAuthError('bad refresh token'),
        ):
            self._fail_401()

        self.connection.refresh_from_db()
        self.assertEqual(self.connection.access_token, '')

    def test_should_drop_the_grant_when_there_is_nothing_to_renew_with(
        self,
    ) -> None:
        self.connection.refresh_token = ''
        self.connection.save(update_fields=['refresh_token'])

        self._fail_401()

        self.connection.refresh_from_db()
        self.assertEqual(self.connection.access_token, '')
