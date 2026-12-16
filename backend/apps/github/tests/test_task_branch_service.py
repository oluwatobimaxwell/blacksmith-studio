from __future__ import annotations

from unittest.mock import MagicMock

from django.test import TestCase

from apps.github.services.task_branch_service import (
    CreateBranchResult,
    GithubNotConfigured,
    ProjectBranchService,
    TaskBranchService,
)
from apps.sprints.models import SprintEvent, SprintEventAction
from apps.sprints.services import ActorContext
from clients.github import (
    CreatedBranch,
    GithubBranchExistsError,
    GithubBranchInfo,
    GithubForbiddenError,
    GithubNotFoundError,
)

from apps.github.tests._factories import make_project, make_sprint, make_task, make_user


def _stub_client(
    *,
    create_return: CreatedBranch | None = None,
    create_raises: Exception | None = None,
) -> MagicMock:
    client = MagicMock()
    if create_raises is not None:
        client.create_branch_from.side_effect = create_raises
    else:
        client.create_branch_from.return_value = create_return
    return client


def _service(client: MagicMock) -> tuple[TaskBranchService, MagicMock]:
    factory = MagicMock(return_value=client)
    service = TaskBranchService(github_client_factory=factory)
    return service, factory


class CreateOrLinkBranchTests(TestCase):
    def setUp(self) -> None:
        self.user = make_user(email='apprentice@example.com')
        self.project = make_project(
            self.user, repo_full_name='octo/repo',
        )
        self.project.github_installation_id = 42
        self.project.save(update_fields=['github_installation_id'])
        self.sprint = make_sprint(self.project, code='HSEC')
        self.task = make_task(
            self.sprint, code='HSEC-004', title='Student sign-up endpoint',
        )
        self.actor = ActorContext(user=self.user)

    def test_returns_result_and_persists_branch_on_success(self) -> None:
        client = _stub_client(
            create_return=CreatedBranch(
                ref='refs/heads/feat/HSEC-004-x',
                sha='abc123',
                source_branch='main',
            ),
        )
        service, factory = _service(client)

        result = service.create_or_link_branch(
            actor=self.actor,
            task=self.task,
            branch_name='feat/HSEC-004-x',
        )

        self.task.refresh_from_db()
        self.assertEqual(self.task.github_branch, 'feat/HSEC-004-x')
        self.assertIsInstance(result, CreateBranchResult)
        self.assertFalse(result.was_existing)
        self.assertEqual(result.source_branch, 'main')

        factory.assert_called_once_with(42)
        client.create_branch_from.assert_called_once_with(
            'octo/repo', 'feat/HSEC-004-x', from_branch=None,
        )

    def test_threads_from_branch_through_to_client(self) -> None:
        client = _stub_client(
            create_return=CreatedBranch(
                ref='refs/heads/feat/x',
                sha='abc',
                source_branch='develop',
            ),
        )
        service, _ = _service(client)

        result = service.create_or_link_branch(
            actor=self.actor,
            task=self.task,
            branch_name='feat/x',
            from_branch='develop',
        )

        client.create_branch_from.assert_called_once_with(
            'octo/repo', 'feat/x', from_branch='develop',
        )
        self.assertEqual(result.source_branch, 'develop')

    def test_soft_successes_when_branch_already_exists_on_github(self) -> None:
        client = _stub_client(
            create_raises=GithubBranchExistsError(
                'Reference already exists', 422,
            ),
        )
        service, _ = _service(client)

        result = service.create_or_link_branch(
            actor=self.actor,
            task=self.task,
            branch_name='feat/HSEC-004-x',
        )

        self.task.refresh_from_db()
        self.assertEqual(self.task.github_branch, 'feat/HSEC-004-x')
        self.assertTrue(result.was_existing)
        self.assertEqual(result.source_branch, '')

    def test_soft_success_preserves_explicit_from_branch_label(self) -> None:
        client = _stub_client(
            create_raises=GithubBranchExistsError(
                'Reference already exists', 422,
            ),
        )
        service, _ = _service(client)

        result = service.create_or_link_branch(
            actor=self.actor,
            task=self.task,
            branch_name='feat/x',
            from_branch='develop',
        )

        self.assertTrue(result.was_existing)
        self.assertEqual(result.source_branch, 'develop')

    def test_writes_audit_event_with_github_diff(self) -> None:
        client = _stub_client(
            create_return=CreatedBranch(
                ref='refs/heads/feat/HSEC-004-x',
                sha='abc',
                source_branch='main',
            ),
        )
        service, _ = _service(client)

        service.create_or_link_branch(
            actor=self.actor,
            task=self.task,
            branch_name='feat/HSEC-004-x',
        )

        events = SprintEvent.objects.filter(
            task=self.task, action=SprintEventAction.TASK_UPDATED,
        )
        self.assertEqual(events.count(), 1)
        self.assertEqual(
            events[0].payload['github']['to']['branch'],
            'feat/HSEC-004-x',
        )

    def test_rejects_when_project_has_no_repo(self) -> None:
        self.project.repo_full_name = ''
        self.project.save(update_fields=['repo_full_name'])
        client = _stub_client()
        service, _ = _service(client)

        with self.assertRaises(GithubNotConfigured):
            service.create_or_link_branch(
                actor=self.actor,
                task=self.task,
                branch_name='feat/x',
            )

        client.create_branch_from.assert_not_called()
        self.task.refresh_from_db()
        self.assertEqual(self.task.github_branch, '')

    def test_rejects_when_project_has_no_installation(self) -> None:
        self.project.github_installation_id = None
        self.project.save(update_fields=['github_installation_id'])
        client = _stub_client()
        service, _ = _service(client)

        with self.assertRaises(GithubNotConfigured):
            service.create_or_link_branch(
                actor=self.actor,
                task=self.task,
                branch_name='feat/x',
            )

        client.create_branch_from.assert_not_called()

    def test_propagates_forbidden_without_persisting(self) -> None:
        client = _stub_client(
            create_raises=GithubForbiddenError(
                'Resource not accessible by integration', 403,
            ),
        )
        service, _ = _service(client)

        with self.assertRaises(GithubForbiddenError):
            service.create_or_link_branch(
                actor=self.actor,
                task=self.task,
                branch_name='feat/x',
            )

        self.task.refresh_from_db()
        self.assertEqual(self.task.github_branch, '')

    def test_propagates_not_found_without_persisting(self) -> None:
        client = _stub_client(
            create_raises=GithubNotFoundError('Not Found', 404),
        )
        service, _ = _service(client)

        with self.assertRaises(GithubNotFoundError):
            service.create_or_link_branch(
                actor=self.actor,
                task=self.task,
                branch_name='feat/x',
            )

        self.task.refresh_from_db()
        self.assertEqual(self.task.github_branch, '')


class ProjectBranchServiceTests(TestCase):
    def setUp(self) -> None:
        self.user = make_user(email='owner@example.com')
        self.project = make_project(self.user, repo_full_name='octo/repo')
        self.project.github_installation_id = 42
        self.project.save(update_fields=['github_installation_id'])

    def test_passes_through_to_client_and_returns_branches(self) -> None:
        client = MagicMock()
        client.list_branches.return_value = [
            GithubBranchInfo(
                name='main', commit_sha='abc',
                is_default=True, is_protected=True,
            ),
            GithubBranchInfo(
                name='dev', commit_sha='ddd',
                is_default=False, is_protected=False,
            ),
        ]
        factory = MagicMock(return_value=client)
        service = ProjectBranchService(github_client_factory=factory)

        result = service.list_branches(self.project)

        factory.assert_called_once_with(42)
        client.list_branches.assert_called_once_with('octo/repo')
        self.assertEqual([b.name for b in result], ['main', 'dev'])

    def test_rejects_when_project_not_connected(self) -> None:
        self.project.github_installation_id = None
        self.project.save(update_fields=['github_installation_id'])
        client = MagicMock()
        factory = MagicMock(return_value=client)
        service = ProjectBranchService(github_client_factory=factory)

        with self.assertRaises(GithubNotConfigured):
            service.list_branches(self.project)

        client.list_branches.assert_not_called()
