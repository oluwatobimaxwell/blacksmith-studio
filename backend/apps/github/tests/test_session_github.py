"""The repository a ticket's chat session points `gh` at."""

from __future__ import annotations

from django.test import TestCase

from apps.github.services.session_github import SessionGithub
from apps.sprints.services.__tests__._factories import seed_teammate_task


class SessionGithubTests(TestCase):
    def setUp(self) -> None:
        _, _, self.task = seed_teammate_task()

    def test_should_point_gh_at_the_repository_before_the_owner_connects_github(self) -> None:
        self.assertEqual(SessionGithub.for_project(self.task.sprint.project).repo, 'acme/atlas')

    def test_should_have_nothing_for_a_project_with_no_repository(self) -> None:
        type(self.task.sprint.project).objects.filter(pk=self.task.sprint.project_id).update(repo_full_name='')
        self.task.refresh_from_db()

        self.assertIsNone(SessionGithub.for_project(self.task.sprint.project))
