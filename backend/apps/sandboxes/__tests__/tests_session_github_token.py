"""A session's ways into the app beside its tools: its own tools address, and the developer's GitHub token for its
`gh`, renewed when GitHub refused the last one."""

from __future__ import annotations

from unittest import mock

from django.test import TestCase, override_settings

from apps.sandboxes.enums import SandboxState
from apps.sandboxes.models import Sandbox
from apps.sandboxes.services.git_gate import GitGrants
from apps.sandboxes.__tests__._factories import seed_task


@override_settings(GIT_GATE_URL='http://backend:8000/git-gate')
class ToolsAddressTests(TestCase):
    def test_should_hand_each_run_its_own_tools_address(self) -> None:
        task = seed_task()
        sandbox = Sandbox.objects.create(project=task.sprint.project, task=task, state=SandboxState.READY)
        opened = GitGrants().open(sandbox=sandbox, branch='feat/x')

        self.assertTrue(opened.agent_tools_url.startswith('http://backend:8000/git-gate/'))
        self.assertTrue(opened.agent_tools_url.endswith('/agent'))


@override_settings(GIT_GATE_URL='http://backend:8000/git-gate')
class GithubTokenEndpointTests(TestCase):
    """The session's `gh` asks for the developer's token on every run, renewed when GitHub refused the last one."""

    def setUp(self) -> None:
        from datetime import timedelta

        from django.utils import timezone

        from apps.github.models import GithubConnection

        self.task = seed_task()
        self.task.assignee_user = self.task.sprint.project.user
        self.task.save(update_fields=['assignee_user'])
        sandbox = Sandbox.objects.create(project=self.task.sprint.project, task=self.task, state=SandboxState.READY)
        self.opened = GitGrants().open(sandbox=sandbox, branch='feat/x')
        self.connection = GithubConnection.objects.create(
            user=self.task.assignee_user,
            access_token='ghu_live',
            refresh_token='ghr_current',
            expires_at=timezone.now() + timedelta(hours=4),
            refresh_token_expires_at=timezone.now() + timedelta(days=180),
            github_user_id=7,
            github_username='octocat',
        )

    def _get(self, query: str = ''):
        return self.client.get(f"{self.opened.agent_tools_url.removeprefix('http://backend:8000')}/github-token{query}")

    def test_should_hand_over_the_developers_live_token(self) -> None:
        response = self._get()

        self.assertEqual((response.status_code, response.content.decode().strip()), (200, 'ghu_live'))

    def test_should_renew_it_when_asked_after_github_refused_it(self) -> None:
        from apps.github.services.oauth import AccessTokenResult

        renewed = AccessTokenResult(
            access_token='ghu_fresh', refresh_token='ghr_next', expires_in=28800,
            refresh_token_expires_in=15552000, scope='', token_type='bearer',
        )
        with mock.patch('apps.github.services.connection_tokens.GithubOAuthService.refresh', return_value=renewed):
            response = self._get('?renew=1')

        self.assertEqual(response.content.decode().strip(), 'ghu_fresh')

    def test_should_ask_for_a_reconnect_and_clear_the_grant_when_it_cannot_be_renewed(self) -> None:
        from apps.github.services.oauth import GithubOAuthError

        with mock.patch(
            'apps.github.services.connection_tokens.GithubOAuthService.refresh', side_effect=GithubOAuthError('bad_refresh_token'),
        ):
            response = self._get('?renew=1')

        self.connection.refresh_from_db()
        self.assertEqual(response.status_code, 409)
        self.assertIn('reconnect GitHub', response.content.decode())
        self.assertEqual(self.connection.access_token, '')

    def test_should_ask_for_a_reconnect_when_the_developer_never_connected(self) -> None:
        self.connection.delete()

        response = self._get()

        self.assertEqual(response.status_code, 409)

    def test_should_refuse_a_token_that_opens_no_grant(self) -> None:
        response = self.client.get('/git-gate/not-a-grant/agent/github-token')

        self.assertEqual(response.status_code, 404)
