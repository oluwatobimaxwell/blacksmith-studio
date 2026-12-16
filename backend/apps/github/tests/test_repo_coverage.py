"""`RepoCoverage` — our App made to cover a repository we made on
someone's account, and the installation recorded on the project."""

from __future__ import annotations

from unittest import mock

from django.test import TestCase

from apps.github.services.app_coverage import (
    AccountInstallation,
    AppNotInstalled,
    CoverageUnknown,
    RepoCoverage,
    RepoNotCovered,
)
from apps.projects.models import SetupStep
from clients.github import GithubClientError, GithubInstallation

from apps.github.tests._factories import make_project

REPO = 'rae/backend-ada'
SELECTED = GithubInstallation(id=55, app_slug='lars', account_login='rae', repository_selection='selected')


def account(installation=SELECTED, *, is_known=True) -> AccountInstallation:
    return AccountInstallation(login='rae', installation=installation, is_known=is_known)


class RepoCoverageTests(TestCase):
    def setUp(self) -> None:
        self.project = make_project(repo_full_name=REPO)
        self.project.setup_step = SetupStep.INSTALL_APP
        self.project.save(update_fields=['setup_step'])
        self.app = mock.Mock()
        self.owner = mock.Mock()
        self.owner.get_repo.return_value = mock.Mock(id=9001)
        for target, value in (
            ('clients.github.GithubClient.as_app', mock.Mock(return_value=self.app)),
            ('apps.github.services.app_coverage.repo_coverage.GithubClient', mock.Mock(
                return_value=self.owner, as_app=mock.Mock(return_value=self.app),
            )),
            ('apps.github.services.connection_tokens.GithubConnectionTokenService.for_user',
             mock.Mock(return_value='ghu_owner')),
        ):
            patcher = mock.patch(target, value)
            patcher.start()
            self.addCleanup(patcher.stop)

    def on_account(self, answer: AccountInstallation) -> None:
        patcher = mock.patch.object(AccountInstallation, 'of', return_value=answer)
        patcher.start()
        self.addCleanup(patcher.stop)

    def test_should_record_an_installation_that_already_covers_the_repo(self) -> None:
        self.app.get_repo_installation.return_value = SELECTED

        self.assertEqual(RepoCoverage().cover(self.project), 55)

        self.project.refresh_from_db()
        self.assertEqual(self.project.github_installation_id, 55)
        self.assertEqual(self.project.setup_step, SetupStep.BUILD_SANDBOX)
        self.owner.add_repo_to_installation.assert_not_called()

    def test_should_add_the_repo_to_an_installation_on_selected_repositories(self) -> None:
        self.app.get_repo_installation.side_effect = [None, SELECTED]
        self.on_account(account())

        RepoCoverage().cover(self.project)

        self.owner.add_repo_to_installation.assert_called_once_with(55, 9001)
        self.project.refresh_from_db()
        self.assertEqual(self.project.github_installation_id, 55)

    def test_should_say_when_the_app_is_not_on_the_account(self) -> None:
        self.app.get_repo_installation.return_value = None
        self.on_account(account(None))

        with self.assertRaises(AppNotInstalled):
            RepoCoverage().cover(self.project)

        self.project.refresh_from_db()
        self.assertIsNone(self.project.github_installation_id)
        self.assertEqual(self.project.setup_step, SetupStep.INSTALL_APP)

    def test_should_say_when_github_will_not_add_the_repo(self) -> None:
        self.app.get_repo_installation.return_value = None
        self.on_account(account())
        self.owner.add_repo_to_installation.side_effect = GithubClientError('forbidden', status_code=403)

        with self.assertRaises(RepoNotCovered):
            RepoCoverage().cover(self.project)

    def test_should_say_it_could_not_ask_rather_than_that_it_is_missing(self) -> None:
        self.app.get_repo_installation.side_effect = GithubClientError('down', status_code=502)

        with self.assertRaises(CoverageUnknown):
            RepoCoverage().cover(self.project)
