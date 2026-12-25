from __future__ import annotations

from unittest.mock import MagicMock

from django.test import TestCase

from apps.github.credentials import (
    CredentialPurpose,
    CredentialRegistry,
    CredentialSource,
    NoCredentialAvailable,
    RepoCredential,
)
from apps.github.services.task_pr_service import (
    CreatePrResult,
    GithubNotConfigured,
    NoOAuthGrantError,
    TaskPrService,
)
from apps.sprints.models import Task
from apps.sprints.services import ActorContext
from clients.github import (
    GithubBranchInfo,
    GithubNotFoundError,
    GithubPullRequest,
    GithubValidationError,
)

from apps.github.tests._factories import make_project, make_sprint, make_task, make_user


def _pull(**overrides) -> GithubPullRequest:
    defaults = dict(
        number=42,
        url='https://github.com/octo/repo/pull/42',
        title='Add feature',
        state='open',
        merged=False,
        draft=False,
        head_ref='feat/HSEC-004-x',
        head_sha='c' * 40,
        base_ref='main',
        merged_at=None,
        closed_at=None,
        updated_at='2026-06-05T10:00:00Z',
    )
    defaults.update(overrides)
    return GithubPullRequest(**defaults)


def _oauth_credential(token: str = 'gho_user_token') -> RepoCredential:
    return RepoCredential(
        token=token,
        source=CredentialSource.OAUTH,
        identity='user:1',
        expires_at=None,
    )


def _app_credential() -> RepoCredential:
    return RepoCredential(
        token='ghs_app_install_token',
        source=CredentialSource.APP_INSTALL,
        identity='app_install:42',
        expires_at=None,
    )


def _service_with(
    *,
    user_client: MagicMock,
    app_client: MagicMock | None = None,
    registry: MagicMock | None = None,
) -> tuple[TaskPrService, MagicMock, MagicMock, MagicMock]:
    """Build a TaskPrService with mocked user + installation clients
    and a mocked credential registry.

    Returns `(service, user_client_factory, app_client_factory,
    registry)`. Default registry returns an OAuth credential — tests
    override `registry.resolve` when they need the empty / no-oauth /
    app-fallback branches."""
    app_client = app_client or MagicMock()
    if not isinstance(app_client.find_open_pull_request.return_value, (type(None), GithubPullRequest)):
        # None open for the branch unless a test says otherwise.
        app_client.find_open_pull_request.return_value = None
    user_factory = MagicMock(return_value=user_client)
    app_factory = MagicMock(return_value=app_client)
    if registry is None:
        registry = MagicMock(spec=CredentialRegistry)
        registry.resolve.return_value = _oauth_credential()
    service = TaskPrService(
        credential_registry=registry,
        github_client_factory=app_factory,
        user_client_factory=user_factory,
    )
    return service, user_factory, app_factory, registry


class CreatePrTests(TestCase):
    def setUp(self) -> None:
        self.user = make_user(email='apprentice@example.com')
        self.project = make_project(self.user, repo_full_name='octo/repo')
        self.project.github_installation_id = 42
        self.project.save(update_fields=['github_installation_id'])
        self.sprint = make_sprint(self.project, code='HSEC')
        self.task = make_task(
            self.sprint, code='HSEC-004', title='Sign-up endpoint',
        )
        self.task.github_branch = 'feat/HSEC-004-x'
        self.task.save(update_fields=['github_branch'])
        self.actor = ActorContext(user=self.user)

    def test_should_link_the_one_already_open_rather_than_open_another(self) -> None:
        """An earlier attempt that failed after GitHub had the PR."""
        user_client = MagicMock()
        app_client = MagicMock()
        app_client.find_open_pull_request.return_value = _pull()
        service, _, _, _ = _service_with(user_client=user_client, app_client=app_client)

        service.create_pr(actor=self.actor, task=self.task, title='Add feature', base='main')

        user_client.create_pull_request.assert_not_called()
        self.task.refresh_from_db()
        self.assertEqual(self.task.github_pr_number, 42)

    def test_should_open_pr_and_persist_url_and_number(self) -> None:
        user_client = MagicMock()
        user_client.create_pull_request.return_value = _pull()
        app_client = MagicMock()
        app_client.list_branches.return_value = [
            GithubBranchInfo(
                name='main', commit_sha='abc',
                is_default=True, is_protected=True,
            ),
        ]
        service, user_factory, _, registry = _service_with(
            user_client=user_client, app_client=app_client,
        )

        result = service.create_pr(
            actor=self.actor, task=self.task, title='Add feature',
        )

        self.task.refresh_from_db()
        self.assertEqual(
            self.task.github_pr_url,
            'https://github.com/octo/repo/pull/42',
        )
        self.assertEqual(self.task.github_pr_number, 42)
        self.assertIsInstance(result, CreatePrResult)
        # The PR write goes through the user's OAuth token so GitHub
        # attributes it to the apprentice, not the App.
        registry.resolve.assert_called_once_with(
            project=self.project,
            actor=self.user,
            purpose=CredentialPurpose.USER_ACTION,
        )
        user_factory.assert_called_once_with('gho_user_token')
        user_client.create_pull_request.assert_called_once()

    def test_should_link_the_pull_request_to_its_task(self) -> None:
        """Linked when it is opened, rather than left for a webhook or a
        review to guess from the branch."""
        from apps.github.models import PullRequest

        user_client = MagicMock()
        user_client.create_pull_request.return_value = _pull()
        app_client = MagicMock()
        app_client.list_branches.return_value = [
            GithubBranchInfo(name='main', commit_sha='abc', is_default=True, is_protected=True),
        ]
        service, *_ = _service_with(user_client=user_client, app_client=app_client)

        service.create_pr(actor=self.actor, task=self.task, title='Add feature')

        pr = PullRequest.objects.get(project=self.project, pr_number=42)
        self.assertEqual((pr.task_id, pr.head_branch), (self.task.pk, 'feat/HSEC-004-x'))

    def test_should_use_repo_default_branch_when_base_not_supplied(
        self,
    ) -> None:
        user_client = MagicMock()
        user_client.create_pull_request.return_value = _pull(base_ref='trunk')
        app_client = MagicMock()
        app_client.list_branches.return_value = [
            GithubBranchInfo(
                name='trunk', commit_sha='abc',
                is_default=True, is_protected=False,
            ),
            GithubBranchInfo(
                name='dev', commit_sha='ddd',
                is_default=False, is_protected=False,
            ),
        ]
        service, _, _, _ = _service_with(
            user_client=user_client, app_client=app_client,
        )

        service.create_pr(
            actor=self.actor, task=self.task, title='Add feature',
        )

        user_client.create_pull_request.assert_called_once_with(
            'octo/repo',
            head='feat/HSEC-004-x',
            base='trunk',
            title='Add feature',
            body='',
            draft=False,
        )

    def test_should_honor_explicit_base_branch(self) -> None:
        user_client = MagicMock()
        user_client.create_pull_request.return_value = _pull(base_ref='develop')
        service, _, _, _ = _service_with(user_client=user_client)

        service.create_pr(
            actor=self.actor, task=self.task,
            title='Add feature', base='develop', body='context', draft=True,
        )

        user_client.create_pull_request.assert_called_once_with(
            'octo/repo',
            head='feat/HSEC-004-x',
            base='develop',
            title='Add feature',
            body='context',
            draft=True,
        )

    def test_should_reject_when_task_has_no_branch(self) -> None:
        self.task.github_branch = ''
        self.task.save(update_fields=['github_branch'])
        user_client = MagicMock()
        service, _, _, _ = _service_with(user_client=user_client)

        with self.assertRaises(GithubNotConfigured):
            service.create_pr(
                actor=self.actor, task=self.task, title='Add feature',
            )
        user_client.create_pull_request.assert_not_called()

    def test_should_reject_when_project_not_connected(self) -> None:
        self.project.github_installation_id = None
        self.project.save(update_fields=['github_installation_id'])
        user_client = MagicMock()
        service, _, _, _ = _service_with(user_client=user_client)

        with self.assertRaises(GithubNotConfigured):
            service.create_pr(
                actor=self.actor, task=self.task, title='Add feature',
            )
        user_client.create_pull_request.assert_not_called()

    def test_should_reject_when_registry_has_no_credential(self) -> None:
        """Registry exhausted every provider — no OAuth grant and no
        App install to fall back to. Surface as the reconnect prompt
        so the FE can send the user to /settings/github."""
        registry = MagicMock(spec=CredentialRegistry)
        registry.resolve.side_effect = NoCredentialAvailable(
            project=self.project,
            purpose=CredentialPurpose.USER_ACTION,
            attempts=[],
        )
        user_client = MagicMock()
        service, _, _, _ = _service_with(
            user_client=user_client, registry=registry,
        )

        with self.assertRaises(NoOAuthGrantError):
            service.create_pr(
                actor=self.actor, task=self.task, title='Add feature',
            )
        user_client.create_pull_request.assert_not_called()

    def test_should_reject_when_registry_falls_back_to_app_install(
        self,
    ) -> None:
        """The registry's `USER_ACTION` chain has App install as a
        durability fallback — but for PR writes we MUST attribute the
        action to the user, not the bot. When OAuth's `can_serve` is
        false (empty stored token, revoked grant) the registry cleanly
        resolves to App; the call site rejects that here so the user
        sees the reconnect prompt instead of a PR silently opened
        under the reviewer bot's identity."""
        registry = MagicMock(spec=CredentialRegistry)
        registry.resolve.return_value = _app_credential()
        user_client = MagicMock()
        service, user_factory, _, _ = _service_with(
            user_client=user_client, registry=registry,
        )

        with self.assertRaises(NoOAuthGrantError):
            service.create_pr(
                actor=self.actor, task=self.task, title='Add feature',
            )
        user_factory.assert_not_called()
        user_client.create_pull_request.assert_not_called()


class LinkOpenPrTests(CreatePrTests.__base__):
    """A pull request the teammate opened with `gh`, linked to the ticket."""

    def setUp(self) -> None:
        CreatePrTests.setUp(self)

    def test_should_link_the_one_open_for_the_branch(self) -> None:
        app_client = MagicMock()
        app_client.find_open_pull_request.return_value = _pull(number=7, url='https://github.com/octo/repo/pull/7')
        service, _, _, _ = _service_with(user_client=MagicMock(), app_client=app_client)

        pull = service.link_open_pr(actor=self.actor, task=self.task)

        self.task.refresh_from_db()
        self.assertEqual((pull.number, self.task.github_pr_number), (7, 7))
        app_client.find_open_pull_request.assert_called_once_with('octo/repo', head='feat/HSEC-004-x')

    def test_should_link_nothing_while_none_is_open(self) -> None:
        service, _, _, _ = _service_with(user_client=MagicMock())

        self.assertIsNone(service.link_open_pr(actor=self.actor, task=self.task))
        self.task.refresh_from_db()
        self.assertIsNone(self.task.github_pr_number)


class GetPrTests(TestCase):
    def setUp(self) -> None:
        self.user = make_user(email='apprentice@example.com')
        self.project = make_project(self.user, repo_full_name='octo/repo')
        self.project.github_installation_id = 42
        self.project.save(update_fields=['github_installation_id'])
        self.sprint = make_sprint(self.project, code='HSEC')
        self.task = make_task(
            self.sprint, code='HSEC-004', title='Sign-up endpoint',
        )
        self.task.github_pr_number = 42
        self.task.github_pr_url = 'https://github.com/octo/repo/pull/42'
        self.task.save(update_fields=['github_pr_number', 'github_pr_url'])

    def test_should_return_live_pull_request_from_client(self) -> None:
        app_client = MagicMock()
        app_client.get_pull_request.return_value = _pull(
            state='closed', merged=True,
        )
        service, _, app_factory, registry = _service_with(
            user_client=MagicMock(), app_client=app_client,
        )

        result = service.get_pr(self.task)

        self.assertIsNotNone(result)
        assert result is not None
        self.assertTrue(result.merged)
        # Reads still go through the installation token — no user
        # attribution needed on a read, and no reason to burn a
        # credential-resolve round-trip on the read path.
        app_factory.assert_called_once_with(42)
        app_client.get_pull_request.assert_called_once_with('octo/repo', 42)
        registry.resolve.assert_not_called()

    def test_should_fall_back_to_url_when_number_is_blank(self) -> None:
        self.task.github_pr_number = None
        self.task.save(update_fields=['github_pr_number'])
        app_client = MagicMock()
        app_client.get_pull_request.return_value = _pull()
        service, _, _, _ = _service_with(
            user_client=MagicMock(), app_client=app_client,
        )

        service.get_pr(self.task)
        app_client.get_pull_request.assert_called_once_with('octo/repo', 42)

    def test_should_return_none_when_task_has_no_pr(self) -> None:
        self.task.github_pr_number = None
        self.task.github_pr_url = ''
        self.task.save(update_fields=['github_pr_number', 'github_pr_url'])
        app_client = MagicMock()
        service, _, app_factory, _ = _service_with(
            user_client=MagicMock(), app_client=app_client,
        )

        self.assertIsNone(service.get_pr(self.task))
        app_factory.assert_not_called()

    def test_should_propagate_not_found_when_pr_missing_on_github(
        self,
    ) -> None:
        app_client = MagicMock()
        app_client.get_pull_request.side_effect = GithubNotFoundError(
            'Not Found', 404,
        )
        service, _, _, _ = _service_with(
            user_client=MagicMock(), app_client=app_client,
        )

        with self.assertRaises(GithubNotFoundError):
            service.get_pr(self.task)

    def test_should_reject_when_project_not_connected(self) -> None:
        self.project.github_installation_id = None
        self.project.save(update_fields=['github_installation_id'])
        app_client = MagicMock()
        service, _, _, _ = _service_with(
            user_client=MagicMock(), app_client=app_client,
        )

        with self.assertRaises(GithubNotConfigured):
            service.get_pr(self.task)


class GetPrFilesTests(TestCase):
    """The diff the walkthrough's evidence pane reads.

    Live on every call rather than cached: the conversation asks about
    the change as it stands, and a stored diff would have the
    apprentice defending code they have since rewritten.
    """

    def setUp(self) -> None:
        self.user = make_user(email='apprentice@example.com')
        self.project = make_project(self.user, repo_full_name='octo/repo')
        self.project.github_installation_id = 42
        self.project.save(update_fields=['github_installation_id'])
        self.sprint = make_sprint(self.project)

    def _task(self, **kw) -> Task:
        return make_task(self.sprint, **kw)

    def test_should_return_the_changed_files(self) -> None:
        from clients.github import GithubPullRequestFile

        app_client = MagicMock()
        app_client.list_pull_request_files.return_value = [
            GithubPullRequestFile(
                path='src/app.ts', status='modified',
                additions=3, deletions=1, patch='@@ -1 +1 @@',
            ),
        ]
        service, _, app_factory, _ = _service_with(
            user_client=MagicMock(), app_client=app_client,
        )
        task = self._task()
        task.github_pr_number = 11
        task.save(update_fields=['github_pr_number'])

        files = service.get_pr_files(task)

        app_factory.assert_called_once_with(42)
        app_client.list_pull_request_files.assert_called_once_with(
            'octo/repo', 11,
        )
        self.assertEqual(files[0].path, 'src/app.ts')

    def test_should_not_call_github_for_a_ticket_with_no_pr(self) -> None:
        # A ticket closing on a written note has no diff, and asking
        # GitHub about a PR that does not exist is a round-trip spent
        # to learn nothing.
        app_client = MagicMock()
        service, _, _, _ = _service_with(
            user_client=MagicMock(), app_client=app_client,
        )

        files = service.get_pr_files(self._task())

        self.assertEqual(files, [])
        app_client.list_pull_request_files.assert_not_called()
        app_client.compare_commits.assert_not_called()

    def test_should_compare_the_branch_with_the_default_before_a_pr_is_open(self) -> None:
        app_client = MagicMock()
        app_client.get_repo.return_value.default_branch = 'main'
        app_client.compare_commits.return_value = ['changed']
        service, _, app_factory, _ = _service_with(
            user_client=MagicMock(), app_client=app_client,
        )
        task = self._task()
        task.github_branch = 'feat/atl-7'
        task.save(update_fields=['github_branch'])

        files = service.get_pr_files(task)

        self.assertEqual(files, ['changed'])
        app_factory.assert_called_once_with(42)
        app_client.compare_commits.assert_called_once_with('octo/repo', 'main', 'feat/atl-7')
        app_client.list_pull_request_files.assert_not_called()

    def test_should_compare_the_branch_with_the_base_a_chat_chose(self) -> None:
        app_client = MagicMock()
        app_client.compare_commits.return_value = ['changed']
        service, _, _, _ = _service_with(user_client=MagicMock(), app_client=app_client)
        task = self._task()
        task.github_branch = 'feat/atl-7'
        task.save(update_fields=['github_branch'])
        task.base_branch = 'develop'

        service.get_pr_files(task)

        app_client.compare_commits.assert_called_once_with('octo/repo', 'develop', 'feat/atl-7')
        app_client.get_repo.assert_not_called()


class MergePrTests(TestCase):
    def setUp(self) -> None:
        self.user = make_user(email='apprentice@example.com')
        self.project = make_project(self.user, repo_full_name='octo/repo')
        self.project.github_installation_id = 42
        self.project.save(update_fields=['github_installation_id'])
        self.sprint = make_sprint(self.project, code='HSEC')
        self.task = make_task(
            self.sprint, code='HSEC-004', title='Sign-up endpoint',
        )
        self.task.github_pr_number = 42
        self.task.github_pr_url = 'https://github.com/octo/repo/pull/42'
        self.task.save(update_fields=['github_pr_number', 'github_pr_url'])
        self.actor = ActorContext(user=self.user)

    def test_should_call_merge_via_user_token(self) -> None:
        user_client = MagicMock()
        service, user_factory, _, registry = _service_with(
            user_client=user_client,
        )

        service.merge_pr(actor=self.actor, task=self.task)

        registry.resolve.assert_called_once_with(
            project=self.project,
            actor=self.user,
            purpose=CredentialPurpose.USER_ACTION,
        )
        user_factory.assert_called_once_with('gho_user_token')
        user_client.merge_pull_request.assert_called_once_with(
            'octo/repo', 42, merge_method='merge', sha='',
        )

    def test_should_reject_when_task_has_no_pr(self) -> None:
        self.task.github_pr_number = None
        self.task.github_pr_url = ''
        self.task.save(
            update_fields=['github_pr_number', 'github_pr_url'],
        )
        user_client = MagicMock()
        service, _, _, _ = _service_with(user_client=user_client)

        with self.assertRaises(GithubNotConfigured):
            service.merge_pr(actor=self.actor, task=self.task)
        user_client.merge_pull_request.assert_not_called()

    def test_should_reject_when_registry_has_no_credential(self) -> None:
        registry = MagicMock(spec=CredentialRegistry)
        registry.resolve.side_effect = NoCredentialAvailable(
            project=self.project,
            purpose=CredentialPurpose.USER_ACTION,
            attempts=[],
        )
        user_client = MagicMock()
        service, _, _, _ = _service_with(
            user_client=user_client, registry=registry,
        )

        with self.assertRaises(NoOAuthGrantError):
            service.merge_pr(actor=self.actor, task=self.task)
        user_client.merge_pull_request.assert_not_called()

    def test_should_reject_when_registry_falls_back_to_app_install(
        self,
    ) -> None:
        """Same attribution rule as `create_pr` — a merge done under
        the App would show as the reviewer bot merging code the user
        wrote, which reads as a policy violation on most repos."""
        registry = MagicMock(spec=CredentialRegistry)
        registry.resolve.return_value = _app_credential()
        user_client = MagicMock()
        service, user_factory, _, _ = _service_with(
            user_client=user_client, registry=registry,
        )

        with self.assertRaises(NoOAuthGrantError):
            service.merge_pr(actor=self.actor, task=self.task)
        user_factory.assert_not_called()
        user_client.merge_pull_request.assert_not_called()

    def test_should_propagate_github_validation_error(self) -> None:
        user_client = MagicMock()
        user_client.merge_pull_request.side_effect = GithubValidationError(
            'Pull Request is not mergeable', 405,
        )
        service, _, _, _ = _service_with(user_client=user_client)

        with self.assertRaises(GithubValidationError):
            service.merge_pr(actor=self.actor, task=self.task)
