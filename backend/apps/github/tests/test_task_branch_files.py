"""A ticket's branch read for the studio's files: its folders and files from GitHub, under the explorer's rules."""

from __future__ import annotations

from types import SimpleNamespace
from unittest.mock import MagicMock

from django.test import TestCase

from apps.github.services.task_branch_files import TaskBranchFiles
from apps.projects.services.codebase_file_service import CodebaseReadError
from apps.sprints.models import SprintStatus
from apps.sprints.services.__tests__._factories import (
    actor_for,
    seed_project,
    seed_sprint,
    seed_user,
)
from apps.sprints.services.tasks.task_service import TaskService
from clients.github import GithubClientError, GithubContentEntry, GithubContents


class TaskBranchFilesTests(TestCase):
    def setUp(self) -> None:
        owner = seed_user()
        project = seed_project(owner)
        type(project).objects.filter(pk=project.pk).update(repo_full_name='acme/shop', github_installation_id=7)
        sprint = seed_sprint(type(project).objects.get(pk=project.pk), status=SprintStatus.ACTIVE)
        self.task = TaskService().create_task(actor=actor_for(owner), sprint=sprint, title='Receipts')
        type(self.task).objects.filter(pk=self.task.pk).update(github_branch='feat/receipts')
        self.task.refresh_from_db()
        self.client = MagicMock()
        self.files = TaskBranchFiles(github_client_factory=lambda _: self.client)

    def test_should_list_a_folder_of_the_branch_dirs_first_without_hidden_ones(self) -> None:
        self.client.get_contents.return_value = GithubContents(is_dir=True, entries=(
            GithubContentEntry(name='views.py', type='file', size=120),
            GithubContentEntry(name='node_modules', type='dir', size=0),
            GithubContentEntry(name='api', type='dir', size=0),
            GithubContentEntry(name='vendor', type='submodule', size=0),
        ))

        listing = self.files.list_dir(self.task, 'backend')

        self.client.get_contents.assert_called_once_with('acme/shop', 'backend', 'feat/receipts')
        self.assertEqual([(e.name, e.type) for e in listing.entries], [('api', 'dir'), ('views.py', 'file')])

    def test_should_read_a_file_of_the_branch_whole(self) -> None:
        self.client.get_contents.return_value = GithubContents(is_dir=False, size=12, data=b'print("hi")\n')

        content = self.files.read_file(self.task, '/backend/app.py')

        self.assertEqual((content.path, content.content, content.lines), ('backend/app.py', 'print("hi")\n', 2))

    def test_should_read_the_default_branch_until_the_ticket_has_its_own(self) -> None:
        type(self.task).objects.filter(pk=self.task.pk).update(github_branch='')
        self.task.refresh_from_db()
        self.client.get_repo.return_value = SimpleNamespace(default_branch='main')
        self.client.get_contents.return_value = GithubContents(is_dir=True)

        self.files.list_dir(self.task)

        self.client.get_contents.assert_called_once_with('acme/shop', '', 'main')

    def test_should_refuse_what_the_explorer_refuses(self) -> None:
        cases = {
            'outside_repository': lambda: self.files.read_file(self.task, 'a/../../etc/passwd'),
            'not_found': lambda: self.files.read_file(self.task, '.git/config'),
        }
        for reason, read in cases.items():
            with self.subTest(reason=reason), self.assertRaises(CodebaseReadError) as caught:
                read()
            self.assertEqual(caught.exception.reason, reason)
        self.client.get_contents.assert_not_called()

    def test_should_refuse_a_file_too_big_or_not_text(self) -> None:
        cases = {
            'too_large': ('logo.png', GithubContents(is_dir=False, size=2_000_000, data=None)),
            'binary': ('font.woff2', GithubContents(is_dir=False, size=4, data=b'wOF\x00')),
        }
        for reason, (path, contents) in cases.items():
            self.client.get_contents.return_value = contents
            with self.subTest(reason=reason), self.assertRaises(CodebaseReadError) as caught:
                self.files.read_file(self.task, path)
            self.assertEqual(caught.exception.reason, reason)

    def test_should_send_an_image_on_the_branch_as_base64(self) -> None:
        self.client.get_contents.return_value = GithubContents(is_dir=False, size=4, data=b'\x89PN\x00')

        result = self.files.read_file(self.task, 'assets/logo.png')

        self.assertEqual((result.encoding, result.media_type, result.content), ('base64', 'image/png', 'iVBOAA=='))

    def test_should_say_plainly_when_github_cannot_be_reached(self) -> None:
        self.client.get_contents.side_effect = GithubClientError('boom', 502)

        with self.assertRaises(CodebaseReadError) as caught:
            self.files.list_dir(self.task)

        self.assertEqual(caught.exception.message, 'GitHub could not be reached. Try again in a moment.')

    def test_should_say_nothing_is_there_for_a_missing_path(self) -> None:
        self.client.get_contents.return_value = None

        with self.assertRaises(CodebaseReadError) as caught:
            self.files.read_file(self.task, 'gone.py')

        self.assertEqual(caught.exception.reason, 'not_found')

    def test_should_read_the_default_branch_once_the_tickets_branch_is_deleted(self) -> None:
        self.client.get_repo.return_value = SimpleNamespace(default_branch='main')
        self.client.branch_exists.return_value = False
        self.client.get_contents.side_effect = [None, GithubContents(is_dir=False, size=6, data=b'x = 1\n')]

        content = self.files.read_file(self.task, 'app.py')

        self.assertEqual(content.content, 'x = 1\n')
        self.assertEqual(self.client.get_contents.call_args_list[1].args, ('acme/shop', 'app.py', 'main'))

    def test_should_keep_a_path_missing_from_a_branch_that_is_still_there_missing(self) -> None:
        self.client.branch_exists.return_value = True
        self.client.get_contents.return_value = None

        with self.assertRaises(CodebaseReadError) as caught:
            self.files.read_file(self.task, 'deleted_here.py')

        self.assertEqual(caught.exception.reason, 'not_found')
        self.client.get_contents.assert_called_once()

    def test_should_refuse_a_link_plainly(self) -> None:
        self.client.get_contents.return_value = GithubContents(is_dir=False, is_file=False)

        with self.assertRaises(CodebaseReadError) as caught:
            self.files.read_file(self.task, 'config/current')

        self.assertEqual(caught.exception.reason, 'not_a_file')
