"""Whether visitors can open a project's repository, as GitHub tells a
stranger, kept on the project."""

from __future__ import annotations

from datetime import timedelta
from unittest.mock import MagicMock

from django.test import TestCase
from django.utils import timezone

from apps.projects.models import Project
from apps.sprints.__tests__.factories import make_project, make_user
from clients.github.errors import GithubClientError, GithubNotFoundError

from apps.github.services.repo_visibility import RepoVisibilityService


def _client(**answers):
    client = MagicMock()

    def get_repo(full_name):
        answer = answers[full_name.split('/')[1]]
        if isinstance(answer, Exception):
            raise answer
        return MagicMock(private=answer)

    client.get_repo.side_effect = get_repo
    return client


class RepoVisibilityTests(TestCase):
    def setUp(self) -> None:
        self.user = make_user('dev@forge.dev')

    def _project(self, repo: str, **fields) -> Project:
        project = make_project(self.user)
        Project.objects.filter(pk=project.pk).update(repo_full_name=f'ada/{repo}', **fields)
        return project

    def test_should_save_whether_each_repository_is_public(self) -> None:
        open_repo = self._project('open')
        closed = self._project('closed')
        gone = self._project('gone')

        RepoVisibilityService(_client(open=False, closed=True, gone=GithubNotFoundError('missing', 404))).refresh_stale()

        visibility = dict(Project.objects.values_list('pk', 'repo_is_public'))
        self.assertEqual(
            (visibility[open_repo.pk], visibility[closed.pk], visibility[gone.pk]),
            (True, False, False),
        )

    def test_should_keep_the_last_answer_when_github_does_not_reply(self) -> None:
        project = self._project('flaky', repo_is_public=True)

        RepoVisibilityService(_client(flaky=GithubClientError('timeout'))).refresh_stale()

        self.assertTrue(Project.objects.get(pk=project.pk).repo_is_public)

    def test_should_ask_about_each_repository_once_a_day(self) -> None:
        self._project('fresh', repo_is_public=True, repo_visibility_checked_at=timezone.now() - timedelta(hours=2))
        client = _client(fresh=True)

        RepoVisibilityService(client).refresh_stale()

        client.get_repo.assert_not_called()
