"""Behaviour tests for the credential-resolution layer.

Structure:

  * `CredentialTypesTests`          — value-type invariants (redaction,
    authenticated URL shape, health-status factories).
  * `UserOAuthProviderTests`        — mint, preflight self-heal on 401,
    health-status transitions.
  * `AppInstallProviderTests`       — mint via installation-token API,
    self-heal on 404 (rediscover-or-clear), health.
  * `CredentialAdviceTests`         — the trail as one sentence: what
    a failed build writes onto the row a banner reads.
  * `CredentialRegistryTests`       — resolution cascade: primary wins,
    primary preflight fails → fallback wins, both fail →
    `NoCredentialAvailable` with the trail; per-purpose chains
    honoured.
  * `CircuitBreakerProviderTests`   — opens after N failures,
    short-circuits `can_serve`, resets on success, degrades safely
    when Redis is unavailable.

Everything runs against fakes / mocks; no real network. The single-
file layout is deliberate — the Docker bind-mount cache in dev
misses freshly-created subdirs, so all new tests live in files
that were already mounted (this file counts because it's directly
under `apps/github/tests/`).
"""

from __future__ import annotations

from datetime import timedelta
from unittest.mock import MagicMock, patch

from django.test import TestCase

from apps.github.credentials import (
    AppInstallProvider,
    CircuitBreakerProvider,
    CredentialAdvice,
    CredentialPurpose,
    CredentialRegistry,
    CredentialSource,
    CredentialUnavailable,
    HealthStatus,
    NoCredentialAvailable,
    PreflightResult,
    RepoCredential,
    RepoCredentialProvider,
    ResolutionAttempt,
    UserOAuthProvider,
)
from apps.github.models import GithubConnection
from clients.github import (
    GithubAuthError,
    GithubClientError,
)

from apps.github.tests._factories import make_project, make_user

# ── shared fake provider used by registry + circuit-breaker tests ─


class _FakeProvider(RepoCredentialProvider):
    """A configurable provider whose four methods return whatever the
    test set on the class attribute. Kept generic so each test builds
    its own subclass with the shape it wants — no hidden state, no
    surprising cross-test coupling."""

    source: 'CredentialSource' = CredentialSource.OAUTH

    can_serve_return: bool = True
    mint_return: RepoCredential | None = None
    mint_raises: BaseException | None = None
    preflight_return: PreflightResult | None = None
    health_return: HealthStatus | None = None
    self_heal_calls: list[dict] = []

    def can_serve(self, *, project, actor):
        return self.can_serve_return

    def mint(self, *, project, actor):
        if self.mint_raises is not None:
            raise self.mint_raises
        assert self.mint_return is not None, (
            'Test forgot to set mint_return on the fake provider.'
        )
        return self.mint_return

    def preflight(self, *, project, credential):
        return self.preflight_return or PreflightResult.success()

    def check_health(self, *, project, actor):
        return self.health_return or HealthStatus.healthy()

    def on_preflight_failure(
        self, *, project, actor, credential, result,
    ) -> None:
        self.__class__.self_heal_calls.append(
            {
                'project': project, 'actor': actor,
                'credential': credential, 'result': result,
            },
        )


def _make_credential(
    *,
    source: CredentialSource = CredentialSource.OAUTH,
    token: str = 'tok',
    identity: str = 'user:1',
) -> RepoCredential:
    return RepoCredential(
        token=token, source=source, identity=identity, expires_at=None,
    )


# ── value types ──────────────────────────────────────────────────


class CredentialTypesTests(TestCase):
    def test_repo_credential_repr_redacts_the_token(self) -> None:
        """The dataclass default repr would leak the token. The
        credential explicitly overrides `__repr__` to redact it —
        this is what stops accidental log-line leaks."""
        cred = RepoCredential(
            token='super-secret',
            source=CredentialSource.OAUTH,
            identity='user:42',
            expires_at=None,
        )
        text = repr(cred)
        self.assertNotIn('super-secret', text)
        self.assertIn('<redacted>', text)
        self.assertIn("identity='user:42'", text)

    def test_authenticated_url_matches_the_x_access_token_shape(self) -> None:
        """`https://x-access-token:<token>@github.com/<owner/repo>.git`
        is what `git clone` accepts. The exact shape matters — a
        stray slash or missing scheme breaks git."""
        cred = _make_credential(token='abc')
        url = cred.authenticated_url('octo/repo')
        self.assertEqual(
            url,
            'https://x-access-token:abc@github.com/octo/repo.git',
        )

    def test_health_status_factories_carry_the_right_state(self) -> None:
        healthy = HealthStatus.healthy()
        missing = HealthStatus.missing('go connect', who_can_fix='self')
        stale = HealthStatus.stale('reconnect')
        no_access = HealthStatus.no_access('no repo perms')
        self.assertEqual(healthy.state, 'healthy')
        self.assertEqual(missing.state, 'missing')
        self.assertEqual(missing.who_can_fix, 'self')
        self.assertEqual(stale.state, 'stale')
        self.assertEqual(no_access.state, 'no_access')


# ── UserOAuthProvider ────────────────────────────────────────────


class UserOAuthProviderTests(TestCase):
    def setUp(self) -> None:
        self.user = make_user('actor@example.com')
        self.project = make_project(
            user=self.user, repo_full_name='octo/repo',
        )
        self.provider = UserOAuthProvider()

    def _connect(self, token: str = 'live-token') -> GithubConnection:
        return GithubConnection.objects.create(
            user=self.user, access_token=token,
            github_user_id=1, github_username='actor',
        )

    def test_can_serve_is_false_without_an_actor(self) -> None:
        self.assertFalse(
            self.provider.can_serve(project=self.project, actor=None),
        )

    def test_can_serve_is_false_when_actor_has_no_connection(self) -> None:
        self.assertFalse(
            self.provider.can_serve(project=self.project, actor=self.user),
        )

    def test_can_serve_is_false_when_stored_token_is_empty(self) -> None:
        """The self-heal path clears tokens by setting them to ''.
        `can_serve` must treat that as 'no connection' so the
        registry falls through cleanly on the next request."""
        GithubConnection.objects.create(
            user=self.user, access_token='',
            github_user_id=1, github_username='actor',
        )
        self.assertFalse(
            self.provider.can_serve(project=self.project, actor=self.user),
        )

    def test_can_serve_is_true_when_actor_has_a_live_connection(self) -> None:
        self._connect()
        self.assertTrue(
            self.provider.can_serve(project=self.project, actor=self.user),
        )

    def test_mint_returns_a_credential_from_the_stored_token(self) -> None:
        self._connect(token='the-token')
        credential = self.provider.mint(
            project=self.project, actor=self.user,
        )
        self.assertEqual(credential.token, 'the-token')
        self.assertEqual(credential.source, CredentialSource.OAUTH)
        self.assertEqual(credential.identity, f'user:{self.user.pk}')
        self.assertIsNone(credential.expires_at)

    def test_mint_raises_when_actor_has_no_live_connection(self) -> None:
        with self.assertRaises(CredentialUnavailable):
            self.provider.mint(project=self.project, actor=self.user)

    def test_self_heal_clears_stored_token_on_401(self) -> None:
        """A 401 with OAuth means the token is dead — GitHub already
        rejected it. Clearing on our side stops the resolver picking
        the same dead token up on the next mint attempt."""
        connection = self._connect(token='dead-token')
        credential = self.provider.mint(
            project=self.project, actor=self.user,
        )
        self.provider.on_preflight_failure(
            project=self.project, actor=self.user,
            credential=credential,
            result=PreflightResult.failed(
                status_code=401, message='Bad credentials',
            ),
        )
        connection.refresh_from_db()
        self.assertEqual(connection.access_token, '')

    def test_self_heal_leaves_token_intact_on_404(self) -> None:
        """GitHub returns 404 for private repos the caller can't
        access (private-repo enumeration protection). That does NOT
        prove the token is dead — the same OAuth grant still works
        against every other repo the user has access to. Clearing on
        404 would break PR opens on unrelated projects for a user who
        just lacks read on this specific repo, which is the regression
        that surfaced as 'Reconnect your GitHub account' on projects
        the user IS connected to."""
        connection = self._connect(token='valid-for-other-repos')
        credential = self.provider.mint(
            project=self.project, actor=self.user,
        )
        self.provider.on_preflight_failure(
            project=self.project, actor=self.user,
            credential=credential,
            result=PreflightResult.failed(
                status_code=404, message='Not found',
            ),
        )
        connection.refresh_from_db()
        self.assertEqual(connection.access_token, 'valid-for-other-repos')

    def test_self_heal_leaves_token_intact_on_403(self) -> None:
        """403 is rate-limit or scope — the token isn't necessarily
        dead. Clearing on 403 would clobber a healthy token on a
        transient blip."""
        connection = self._connect(token='rate-limited')
        credential = self.provider.mint(
            project=self.project, actor=self.user,
        )
        self.provider.on_preflight_failure(
            project=self.project, actor=self.user,
            credential=credential,
            result=PreflightResult.failed(
                status_code=403, message='rate limited',
            ),
        )
        connection.refresh_from_db()
        self.assertEqual(connection.access_token, 'rate-limited')

    def test_health_is_healthy_when_connection_present(self) -> None:
        self._connect()
        status = self.provider.check_health(
            project=self.project, actor=self.user,
        )
        self.assertEqual(status.state, 'healthy')

    def test_health_is_missing_when_actor_has_no_connection(self) -> None:
        status = self.provider.check_health(
            project=self.project, actor=self.user,
        )
        self.assertEqual(status.state, 'missing')
        self.assertEqual(status.who_can_fix, 'self')

    def test_health_is_not_applicable_when_no_actor_in_scope(self) -> None:
        """Background jobs run without an actor — the OAuth provider
        can't answer 'is this healthy' because there's no user to
        check. Signal that clearly instead of pretending it's missing."""
        status = self.provider.check_health(
            project=self.project, actor=None,
        )
        self.assertEqual(status.state, 'not_applicable')


# ── AppInstallProvider ───────────────────────────────────────────


class AppInstallProviderTests(TestCase):
    def setUp(self) -> None:
        self.user = make_user('someone@example.com')
        self.project = make_project(
            user=self.user, repo_full_name='octo/repo',
            github_installation_id=42,
        )
        self.provider = AppInstallProvider()

    def test_can_serve_requires_a_stored_installation_id(self) -> None:
        self.project.github_installation_id = None
        self.assertFalse(
            self.provider.can_serve(project=self.project, actor=None),
        )
        self.project.github_installation_id = 42
        self.assertTrue(
            self.provider.can_serve(project=self.project, actor=None),
        )

    @patch(
        'apps.github.credentials.providers.app_install.GithubClient'
        '.mint_installation_token',
        return_value='live-install-token',
    )
    def test_mint_returns_credential_with_ttl_hint(self, mint_mock) -> None:
        credential = self.provider.mint(
            project=self.project, actor=None,
        )
        self.assertEqual(credential.token, 'live-install-token')
        self.assertEqual(credential.source, CredentialSource.APP_INSTALL)
        self.assertEqual(credential.identity, 'app_install:42')
        self.assertIsNotNone(credential.expires_at)
        mint_mock.assert_called_once_with(42)

    @patch(
        'apps.github.credentials.providers.app_install.GithubClient'
        '.mint_installation_token',
        side_effect=GithubAuthError('Bad JWT', 401),
    )
    def test_mint_translates_github_auth_error_into_unavailable(
        self, _mint_mock,
    ) -> None:
        with self.assertRaises(CredentialUnavailable) as ctx:
            self.provider.mint(project=self.project, actor=None)
        self.assertIn('42', str(ctx.exception))

    @patch(
        'apps.github.credentials.providers.app_install.GithubClient'
        '.mint_installation_token',
        side_effect=GithubClientError('502 upstream', 502),
    )
    def test_mint_translates_generic_client_error_into_unavailable(
        self, _mint_mock,
    ) -> None:
        with self.assertRaises(CredentialUnavailable):
            self.provider.mint(project=self.project, actor=None)

    @patch('apps.github.services.repo_setup.RepoSetupService')
    @patch(
        'apps.github.credentials.providers.app_install.GithubClient.as_app',
    )
    def test_self_heal_updates_installation_id_when_discovery_finds_a_new_one(
        self, _as_app, service_cls,
    ) -> None:
        """A 404 with an App-install token = this install lost the
        repo. If a fresh install now covers it (common on repo
        transfer or reinstall), adopt the new id and let the retry
        run."""
        service = MagicMock()
        service.discover_installation.return_value = 99
        service_cls.return_value = service

        credential = _make_credential(
            source=CredentialSource.APP_INSTALL,
            identity='app_install:42',
        )
        self.provider.on_preflight_failure(
            project=self.project, actor=None,
            credential=credential,
            result=PreflightResult.failed(
                status_code=404, message='Not Found',
            ),
        )
        self.project.refresh_from_db()
        self.assertEqual(self.project.github_installation_id, 99)

    @patch(
        'apps.github.services.project_github_status.'
        'ProjectGithubStatusService.clear_stale_installation',
    )
    @patch('apps.github.services.repo_setup.RepoSetupService')
    @patch(
        'apps.github.credentials.providers.app_install.GithubClient.as_app',
    )
    def test_self_heal_clears_stale_install_when_no_replacement_found(
        self, _as_app, service_cls, clear_mock,
    ) -> None:
        """No install now covers the repo → mark stale so the FE
        prompts a reinstall, then let the next provider try."""
        service = MagicMock()
        service.discover_installation.return_value = None
        service_cls.return_value = service

        credential = _make_credential(
            source=CredentialSource.APP_INSTALL,
            identity='app_install:42',
        )
        self.provider.on_preflight_failure(
            project=self.project, actor=None,
            credential=credential,
            result=PreflightResult.failed(
                status_code=404, message='Not Found',
            ),
        )
        clear_mock.assert_called_once_with(self.project)

    def test_self_heal_is_a_no_op_on_non_404_errors(self) -> None:
        """The self-heal path is scoped to 404 (install lost the
        repo). Other statuses shouldn't trigger a rediscovery."""
        with patch(
            'apps.github.services.repo_setup.RepoSetupService',
        ) as service_cls:
            self.provider.on_preflight_failure(
                project=self.project, actor=None,
                credential=_make_credential(),
                result=PreflightResult.failed(
                    status_code=500, message='upstream',
                ),
            )
        service_cls.assert_not_called()

    def test_health_is_missing_when_no_installation_id_stored(self) -> None:
        self.project.github_installation_id = None
        status = self.provider.check_health(
            project=self.project, actor=None,
        )
        self.assertEqual(status.state, 'missing')
        self.assertEqual(status.who_can_fix, 'project_owner')

    def test_health_is_healthy_when_installation_id_present(self) -> None:
        status = self.provider.check_health(
            project=self.project, actor=None,
        )
        self.assertEqual(status.state, 'healthy')


# ── the sentence a reader gets ───────────────────────────────────


class CredentialAdviceTests(TestCase):
    """`str(NoCredentialAvailable)` is the trail, and belongs in a
    log. This is the other reading — one line about what is wrong and
    who can undo it, which is what a failed sandbox build writes onto
    the row that setup, the project banner and the settings panel all
    render."""

    def _attempt(self, status_code: int | None):
        return ResolutionAttempt.preflight_failed(
            UserOAuthProvider, source=CredentialSource.OAUTH,
            detail='Not Found', status_code=status_code,
        )

    def test_should_ask_for_a_reconnect_when_github_rejected_the_token(
        self,
    ) -> None:
        advice = CredentialAdvice(
            attempts=[self._attempt(401)], repo='octo/repo',
        )
        self.assertEqual(advice.sentence(), CredentialAdvice.EXPIRED)

    def test_should_name_the_repository_github_could_not_find(
        self,
    ) -> None:
        advice = CredentialAdvice(
            attempts=[self._attempt(404)], repo='octo/repo',
        )
        self.assertIn('octo/repo', advice.sentence())
        self.assertIn('still exists', advice.sentence())

    def test_should_read_an_empty_trail_as_nothing_connected(self) -> None:
        advice = CredentialAdvice(attempts=[], repo='octo/repo')
        self.assertEqual(advice.sentence(), CredentialAdvice.NOT_CONNECTED)

    def test_should_say_so_when_there_is_no_repository_at_all(self) -> None:
        advice = CredentialAdvice(attempts=[self._attempt(404)], repo='')
        self.assertEqual(advice.sentence(), CredentialAdvice.NO_REPO)

    def test_should_keep_the_trail_out_of_what_a_reader_is_shown(
        self,
    ) -> None:
        """The whole provider walk went out as the body of a "that
        build didn't finish" banner: class names, outcome slugs and
        the project's own id."""
        user = make_user('reader@example.com')
        project = make_project(user=user, repo_full_name='octo/repo')
        exc = NoCredentialAvailable(
            project=project,
            purpose=CredentialPurpose.USER_ACTION,
            attempts=[self._attempt(404)],
        )

        self.assertIn('UserOAuthProvider', str(exc))
        self.assertNotIn('UserOAuthProvider', exc.user_message)
        self.assertNotIn('preflight_failed', exc.user_message)
        self.assertNotIn(str(project.pk), exc.user_message)
        self.assertIn('octo/repo', exc.user_message)


# ── CredentialRegistry ───────────────────────────────────────────


class CredentialRegistryTests(TestCase):
    """The registry's job: walk the chain, return the first success,
    self-heal every failure, raise `NoCredentialAvailable` with the
    full trail when the chain runs out. Every test uses fake
    providers so the cascade logic is isolated from real GitHub."""

    def setUp(self) -> None:
        self.user = make_user('actor@example.com')
        self.project = make_project(
            user=self.user, repo_full_name='octo/repo',
        )

    def _registry_with_chain(self, *chain):
        """Build a one-off registry subclass whose USER_ACTION chain
        is exactly `chain`. Keeps each test's chain composition
        obvious in the test body itself."""

        class _Registry(CredentialRegistry):
            _CHAINS = {
                CredentialPurpose.USER_ACTION: tuple(chain),
                CredentialPurpose.BOT_IDENTITY: (),
                CredentialPurpose.BACKGROUND: (),
            }

        return _Registry()

    def _fake(
        self,
        *,
        can_serve: bool = True,
        mint_credential: RepoCredential | None = None,
        mint_raises: BaseException | None = None,
        preflight: PreflightResult | None = None,
        source: CredentialSource = CredentialSource.OAUTH,
    ) -> type[_FakeProvider]:
        class _P(_FakeProvider):
            self_heal_calls: list[dict] = []

        _P.source = source
        _P.can_serve_return = can_serve
        _P.mint_return = mint_credential or _make_credential(
            source=source,
        )
        _P.mint_raises = mint_raises
        _P.preflight_return = preflight
        return _P

    # ── happy paths ──────────────────────────────────────────────

    def test_should_return_credential_from_the_first_provider_that_succeeds(
        self,
    ) -> None:
        primary_credential = _make_credential(
            token='primary', identity='user:1',
        )
        primary = self._fake(mint_credential=primary_credential)
        fallback = self._fake(mint_credential=_make_credential(
            token='fallback', identity='fallback',
        ))
        registry = self._registry_with_chain(primary, fallback)

        credential = registry.resolve(
            project=self.project, actor=self.user,
            purpose=CredentialPurpose.USER_ACTION,
        )
        self.assertEqual(credential.token, 'primary')

    def test_should_skip_a_provider_that_reports_no_material(self) -> None:
        primary = self._fake(can_serve=False)
        fallback = self._fake(
            mint_credential=_make_credential(token='fallback'),
        )
        registry = self._registry_with_chain(primary, fallback)

        credential = registry.resolve(
            project=self.project, actor=self.user,
            purpose=CredentialPurpose.USER_ACTION,
        )
        self.assertEqual(credential.token, 'fallback')

    def test_should_fall_through_when_primary_mint_raises_unavailable(
        self,
    ) -> None:
        primary = self._fake(
            mint_raises=CredentialUnavailable('upstream 502'),
        )
        fallback = self._fake(
            mint_credential=_make_credential(token='fallback'),
        )
        registry = self._registry_with_chain(primary, fallback)

        credential = registry.resolve(
            project=self.project, actor=self.user,
            purpose=CredentialPurpose.USER_ACTION,
        )
        self.assertEqual(credential.token, 'fallback')

    def test_should_fall_through_when_primary_preflight_fails(self) -> None:
        primary = self._fake(
            preflight=PreflightResult.failed(
                status_code=404, message='Not Found',
            ),
        )
        fallback = self._fake(
            mint_credential=_make_credential(token='fallback'),
        )
        registry = self._registry_with_chain(primary, fallback)

        credential = registry.resolve(
            project=self.project, actor=self.user,
            purpose=CredentialPurpose.USER_ACTION,
        )
        self.assertEqual(credential.token, 'fallback')

    def test_should_invoke_primary_self_heal_when_preflight_fails(self) -> None:
        """The failing provider's `on_preflight_failure` hook must
        run — that's where each source cleans up (clears a stale
        token, tries to rediscover an install). Skipping it means
        the same failure recurs forever."""
        primary = self._fake(
            preflight=PreflightResult.failed(
                status_code=404, message='dead',
            ),
        )
        fallback = self._fake(
            mint_credential=_make_credential(token='fallback'),
        )
        registry = self._registry_with_chain(primary, fallback)

        registry.resolve(
            project=self.project, actor=self.user,
            purpose=CredentialPurpose.USER_ACTION,
        )
        self.assertEqual(len(primary.self_heal_calls), 1)
        call = primary.self_heal_calls[0]
        self.assertEqual(call['project'], self.project)
        self.assertEqual(call['actor'], self.user)

    def test_should_not_run_self_heal_when_primary_wins(self) -> None:
        primary = self._fake()
        fallback = self._fake(
            mint_credential=_make_credential(token='fallback'),
        )
        registry = self._registry_with_chain(primary, fallback)

        registry.resolve(
            project=self.project, actor=self.user,
            purpose=CredentialPurpose.USER_ACTION,
        )
        self.assertEqual(primary.self_heal_calls, [])

    # ── failure paths ────────────────────────────────────────────

    def test_should_raise_no_credential_available_when_the_chain_is_exhausted(
        self,
    ) -> None:
        primary = self._fake(can_serve=False)
        fallback = self._fake(
            preflight=PreflightResult.failed(
                status_code=404, message='no access',
            ),
        )
        registry = self._registry_with_chain(primary, fallback)

        with self.assertRaises(NoCredentialAvailable) as ctx:
            registry.resolve(
                project=self.project, actor=self.user,
                purpose=CredentialPurpose.USER_ACTION,
            )
        # The exception carries the full attempt trail — each
        # provider's outcome shows up in the rendered message.
        self.assertEqual(len(ctx.exception.attempts), 2)
        outcomes = [a.outcome for a in ctx.exception.attempts]
        self.assertEqual(outcomes, ['no_material', 'preflight_failed'])
        # And what GitHub answered, which is the one part of the trail
        # that turns into a sentence somebody can act on.
        self.assertEqual(ctx.exception.attempts[1].status_code, 404)
        self.assertIn('octo/repo', ctx.exception.user_message)

    def test_should_not_let_a_raising_self_heal_break_resolution(self) -> None:
        """A buggy `on_preflight_failure` implementation can't take
        the whole resolver down — the next provider deserves a fair
        try. The registry swallows + logs; the resolution walks on."""
        class _BrokenPrimary(_FakeProvider):
            source = CredentialSource.OAUTH
            self_heal_calls: list[dict] = []
            can_serve_return = True
            mint_return = _make_credential()
            preflight_return = PreflightResult.failed(
                status_code=500, message='blip',
            )

            def on_preflight_failure(self, **_kwargs):
                raise RuntimeError('accidental raise in self-heal')

        fallback = self._fake(
            mint_credential=_make_credential(token='fallback'),
        )
        registry = self._registry_with_chain(_BrokenPrimary, fallback)

        credential = registry.resolve(
            project=self.project, actor=self.user,
            purpose=CredentialPurpose.USER_ACTION,
        )
        self.assertEqual(credential.token, 'fallback')

    # ── purpose semantics ───────────────────────────────────────

    def test_default_chain_for_user_action_prefers_oauth_then_falls_back(
        self,
    ) -> None:
        chain = CredentialRegistry._CHAINS[
            CredentialPurpose.USER_ACTION
        ]
        self.assertEqual(
            [cls.__name__ for cls in chain],
            ['UserOAuthProvider', 'AppInstallProvider'],
        )

    def test_default_chain_for_bot_identity_is_app_install_only(self) -> None:
        chain = CredentialRegistry._CHAINS[
            CredentialPurpose.BOT_IDENTITY
        ]
        self.assertEqual(
            [cls.__name__ for cls in chain],
            ['AppInstallProvider'],
        )

    def test_default_chain_for_background_is_app_install_only(self) -> None:
        chain = CredentialRegistry._CHAINS[
            CredentialPurpose.BACKGROUND
        ]
        self.assertEqual(
            [cls.__name__ for cls in chain],
            ['AppInstallProvider'],
        )

    # ── health surface ──────────────────────────────────────────

    def test_health_reports_every_provider_seen_across_chains(self) -> None:
        """Every provider that appears in ANY chain gets a slot in
        the health report — the FE reads by source without caring
        which chain it came from."""
        # Real registry, not a fake — this exercises the actual
        # provider set the app runs with.
        registry = CredentialRegistry()
        project = make_project(
            repo_full_name='octo/repo',
            github_installation_id=None,
        )
        actor = make_user('health@example.com')
        report = registry.health(project=project, actor=actor)
        # Both real sources show up.
        self.assertIn(CredentialSource.OAUTH, report)
        self.assertIn(CredentialSource.APP_INSTALL, report)


# ── CircuitBreakerProvider ───────────────────────────────────────


class _FakeRedis:
    """In-memory Redis stand-in with just the operations the breaker
    uses: `get`, `pipeline().incr/expire/execute()`, `delete`. Kept
    tiny so the breaker's semantics stay the star of the tests."""

    def __init__(self) -> None:
        self.store: dict[str, int] = {}

    def get(self, key: str):
        return self.store.get(key)

    def delete(self, key: str) -> None:
        self.store.pop(key, None)

    class _Pipeline:
        def __init__(self, parent: '_FakeRedis') -> None:
            self._parent = parent
            self._ops: list[tuple[str, str]] = []

        def incr(self, key: str) -> '_FakeRedis._Pipeline':
            self._ops.append(('incr', key))
            return self

        def expire(self, key: str, _seconds: int) -> '_FakeRedis._Pipeline':
            # Store size isn't time-aware in this fake — the breaker
            # under test doesn't rely on expiry semantics beyond
            # "eventually the counter resets".
            self._ops.append(('expire', key))
            return self

        def execute(self) -> None:
            for op, key in self._ops:
                if op == 'incr':
                    self._parent.store[key] = int(
                        self._parent.store.get(key, 0),
                    ) + 1

    def pipeline(self) -> '_FakeRedis._Pipeline':
        return self._Pipeline(self)


class CircuitBreakerProviderTests(TestCase):
    def setUp(self) -> None:
        self.project = make_project(
            repo_full_name='octo/repo',
            github_installation_id=42,
        )
        self.credential = _make_credential(
            source=CredentialSource.APP_INSTALL,
            identity='app_install:42',
        )
        self.redis = _FakeRedis()

        class _Inner(_FakeProvider):
            source = CredentialSource.APP_INSTALL
            self_heal_calls: list[dict] = []
            preflight_return = PreflightResult.success()

        _Inner.mint_return = self.credential
        self.inner_cls = _Inner
        self.inner = _Inner()

    def _breaker(
        self, *, threshold: int = 2,
    ) -> CircuitBreakerProvider:
        return CircuitBreakerProvider(
            self.inner,
            failure_threshold=threshold,
            cooldown=timedelta(minutes=5),
            redis_client=self.redis,
        )

    def test_should_delegate_source_to_inner_provider(self) -> None:
        breaker = self._breaker()
        self.assertEqual(breaker.source, CredentialSource.APP_INSTALL)

    def test_should_pass_through_can_serve_when_counter_is_below_threshold(
        self,
    ) -> None:
        breaker = self._breaker(threshold=3)
        self.redis.store[breaker._key(self.project)] = 1
        self.assertTrue(
            breaker.can_serve(project=self.project, actor=None),
        )

    def test_should_short_circuit_can_serve_when_counter_hits_threshold(
        self,
    ) -> None:
        """The whole point of the breaker: once N failures land,
        skip the mint attempt entirely so the registry falls through
        to the next provider without burning a round-trip."""
        breaker = self._breaker(threshold=2)
        self.redis.store[breaker._key(self.project)] = 2
        self.assertFalse(
            breaker.can_serve(project=self.project, actor=None),
        )

    def test_should_increment_counter_on_preflight_failure(self) -> None:
        breaker = self._breaker()
        self.inner_cls.preflight_return = PreflightResult.failed(
            status_code=404, message='no access',
        )
        breaker.preflight(
            project=self.project, credential=self.credential,
        )
        breaker.preflight(
            project=self.project, credential=self.credential,
        )
        self.assertEqual(
            self.redis.store[breaker._key(self.project)], 2,
        )

    def test_should_reset_counter_on_preflight_success(self) -> None:
        breaker = self._breaker()
        self.redis.store[breaker._key(self.project)] = 5
        breaker.preflight(
            project=self.project, credential=self.credential,
        )
        self.assertNotIn(breaker._key(self.project), self.redis.store)

    def test_should_degrade_to_pass_through_when_redis_is_unavailable(
        self,
    ) -> None:
        """If Redis is down we lose the durability boost but the
        wrapped provider is still available — the breaker never
        makes things WORSE than pass-through. Threshold checks
        return False for 'open' when it can't read state."""
        breaker = CircuitBreakerProvider(
            self.inner,
            failure_threshold=1,
            cooldown=timedelta(minutes=5),
            redis_client=None,  # explicitly no Redis
        )
        with patch.object(CircuitBreakerProvider, '_redis', return_value=None):
            self.assertTrue(
                breaker.can_serve(project=self.project, actor=None),
            )

    def test_should_forward_self_heal_calls_to_inner(self) -> None:
        breaker = self._breaker()
        result = PreflightResult.failed(
            status_code=401, message='dead',
        )
        breaker.on_preflight_failure(
            project=self.project, actor=None,
            credential=self.credential, result=result,
        )
        self.assertEqual(len(self.inner_cls.self_heal_calls), 1)
        self.assertEqual(
            self.inner_cls.self_heal_calls[0]['result'], result,
        )
