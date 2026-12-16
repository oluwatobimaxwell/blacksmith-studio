"""A project's repository read on one of its branches, for picking an environment's Compose file."""

from __future__ import annotations

from types import SimpleNamespace
from unittest.mock import MagicMock

from django.test import TestCase

from apps.github.services.project_branch_files import ProjectBranchFiles
from apps.projects.services.codebase_file_service import CodebaseReadError
from apps.sprints.services.__tests__._factories import seed_project, seed_user
from clients.github import GithubContentEntry, GithubContents


class ProjectBranchFilesTests(TestCase):
    def setUp(self) -> None:
        project = seed_project(seed_user())
        type(project).objects.filter(pk=project.pk).update(repo_full_name='acme/shop', github_installation_id=7)
        self.project = type(project).objects.get(pk=project.pk)
        self.client = MagicMock()
        self.files = ProjectBranchFiles(github_client_factory=lambda _: self.client)

    def test_should_list_a_folder_of_the_branch_asked_for(self) -> None:
        self.client.get_contents.return_value = GithubContents(is_dir=True, entries=(
            GithubContentEntry(name='compose.yml', type='file', size=80),
            GithubContentEntry(name='deploy', type='dir', size=0),
        ))

        listing = self.files.list_dir(self.project, 'develop', 'infra')

        self.client.get_contents.assert_called_once_with('acme/shop', 'infra', 'develop')
        self.assertEqual([(e.name, e.type) for e in listing.entries], [('deploy', 'dir'), ('compose.yml', 'file')])

    def test_should_read_the_default_branch_when_none_is_named(self) -> None:
        self.client.get_repo.return_value = SimpleNamespace(default_branch='main')
        self.client.get_contents.return_value = GithubContents(is_dir=True)

        self.files.list_dir(self.project, '')

        self.client.get_contents.assert_called_once_with('acme/shop', '', 'main')

    def test_should_say_the_path_is_not_on_the_branch(self) -> None:
        self.client.get_contents.return_value = None

        with self.assertRaisesMessage(CodebaseReadError, 'There is nothing at that path on develop.'):
            self.files.list_dir(self.project, 'develop', 'gone')
