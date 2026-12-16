"""Unit tests for `ProjectGithubStatusService`.

The service reads local DB state only — no GitHub calls. One test
per DB shape (OAuth row absent / present, installation id absent /
present, repo linked / not linked).
"""

from __future__ import annotations

from django.test import TestCase

from apps.github.models import GithubConnection
from apps.github.services.project_github_status import (
    ProjectGithubStatusService,
    StatusReason,
)

from apps.github.tests._factories import make_project, make_user


def _make_connection(user, **overrides) -> GithubConnection:
    defaults = dict(
        user=user,
        access_token='gho_x',
        scope='read:user repo',
        github_user_id=42,
        github_username='octocat',
        github_avatar_url='https://avatars/octocat.png',
    )
    defaults.update(overrides)
    return GithubConnection.objects.create(**defaults)


class ForUserTests(TestCase):
    def setUp(self) -> None:
        self.user = make_user(email='apprentice@example.com')

    def test_should_report_oauth_missing_when_no_connection(self) -> None:
        status = ProjectGithubStatusService.for_user(self.user)
        self.assertFalse(status.is_connected)
        self.assertEqual(status.reason, StatusReason.OAUTH_MISSING)
        self.assertFalse(status.oauth.connected)
        self.assertIsNone(status.app)
        self.assertIsNone(status.repo)

    def test_should_report_ok_when_connection_row_exists(self) -> None:
        _make_connection(self.user)
        status = ProjectGithubStatusService.for_user(self.user)
        self.assertTrue(status.is_connected)
        self.assertEqual(status.reason, StatusReason.OK)
        self.assertTrue(status.oauth.connected)
        self.assertEqual(status.oauth.username, 'octocat')
        self.assertEqual(
            status.oauth.avatar_url, 'https://avatars/octocat.png',
        )

    def test_should_report_oauth_missing_when_stored_token_is_blank(
        self,
    ) -> None:
        """The credential registry's OAuth self-heal blanks
        `access_token` when GitHub rejects the grant. Reporting such a
        row as "connected" would leave the FE showing a green status
        for a user whose PR creates fail with "reconnect your GitHub
        account" — the contradiction that made the recent regression
        so confusing to users."""
        _make_connection(self.user, access_token='')
        status = ProjectGithubStatusService.for_user(self.user)
        self.assertFalse(status.is_connected)
        self.assertEqual(status.reason, StatusReason.OAUTH_MISSING)
        self.assertFalse(status.oauth.connected)


class ForProjectTests(TestCase):
    def setUp(self) -> None:
        self.user = make_user(email='apprentice@example.com')
        self.project = make_project(
            self.user,
            repo_full_name='octo/repo',
            github_installation_id=42,
        )

    def test_should_report_oauth_missing_when_no_connection(self) -> None:
        status = ProjectGithubStatusService.for_project(self.project)
        self.assertFalse(status.is_connected)
        self.assertEqual(status.reason, StatusReason.OAUTH_MISSING)
        # Lower layers still echo the persisted DB state so the FE can
        # show "the repo IS linked but you have no OAuth".
        self.assertEqual(status.app.installation_id, 42)
        self.assertEqual(status.repo.full_name, 'octo/repo')

    def test_should_report_repo_missing_when_no_repo_linked(self) -> None:
        _make_connection(self.user)
        self.project.repo_full_name = ''
        self.project.save(update_fields=['repo_full_name'])
        status = ProjectGithubStatusService.for_project(self.project)
        self.assertFalse(status.is_connected)
        self.assertEqual(status.reason, StatusReason.REPO_MISSING)
        self.assertFalse(status.repo.linked)

    def test_should_report_app_missing_when_installation_id_null(
        self,
    ) -> None:
        _make_connection(self.user)
        self.project.github_installation_id = None
        self.project.save(update_fields=['github_installation_id'])
        status = ProjectGithubStatusService.for_project(self.project)
        self.assertFalse(status.is_connected)
        self.assertEqual(status.reason, StatusReason.APP_MISSING)
        self.assertFalse(status.app.installed)

    def test_should_report_ok_when_every_layer_is_persisted(self) -> None:
        _make_connection(self.user)
        status = ProjectGithubStatusService.for_project(self.project)
        self.assertTrue(status.is_connected)
        self.assertEqual(status.reason, StatusReason.OK)
        self.assertTrue(status.oauth.connected)
        self.assertTrue(status.app.installed)
        self.assertEqual(status.app.installation_id, 42)
        self.assertTrue(status.repo.accessible)
        self.assertEqual(status.repo.full_name, 'octo/repo')

    def test_should_report_oauth_missing_when_stored_token_is_blank(
        self,
    ) -> None:
        """Project-scoped status must apply the same empty-token guard
        as the user-scoped check — same regression symptom otherwise:
        banner shows "connected" while every credential-consuming
        action prompts the user to reconnect."""
        _make_connection(self.user, access_token='')
        status = ProjectGithubStatusService.for_project(self.project)
        self.assertFalse(status.is_connected)
        self.assertEqual(status.reason, StatusReason.OAUTH_MISSING)
        self.assertFalse(status.oauth.connected)


class ClearStaleInstallationTests(TestCase):
    def setUp(self) -> None:
        self.user = make_user(email='apprentice@example.com')
        self.project = make_project(
            self.user,
            repo_full_name='octo/repo',
            github_installation_id=42,
        )

    def test_should_null_the_installation_id(self) -> None:
        ProjectGithubStatusService.clear_stale_installation(self.project)
        self.project.refresh_from_db()
        self.assertIsNone(self.project.github_installation_id)

    def test_should_noop_when_installation_id_already_null(self) -> None:
        self.project.github_installation_id = None
        self.project.save(update_fields=['github_installation_id'])
        ProjectGithubStatusService.clear_stale_installation(self.project)
        self.project.refresh_from_db()
        self.assertIsNone(self.project.github_installation_id)
