"""Deleting a project takes its checkout with it."""

from __future__ import annotations

from unittest.mock import patch

from rest_framework.test import APITestCase

from apps.projects.models import (
    Archetype, Project, SetupPath, Specialization,
)
from apps.users.models import CustomUser

DELAY = 'apps.ai.tasks.remove_codebase.run_codebase_remove.delay'


class ProjectDeleteCleanupTests(APITestCase):
    def setUp(self) -> None:
        self.user = CustomUser.objects.create_user(
            email='owner@example.com', password='hunter22',
        )
        self.project = Project.objects.create(
            user=self.user, name='Atlas',
            archetype=Archetype.STARTUP_SENIOR,
            specialization=Specialization.FULLSTACK,
            setup_path=SetupPath.NEW,
        )
        self.client.force_authenticate(user=self.user)

    def test_should_queue_codebase_removal_when_the_owner_deletes(self) -> None:
        project_id = str(self.project.id)

        with patch(DELAY) as delay, self.captureOnCommitCallbacks(execute=True):
            response = self.client.delete(f'/api/projects/{project_id}/')

        self.assertEqual(response.status_code, 204)
        self.assertFalse(Project.objects.filter(pk=project_id).exists())
        delay.assert_called_once_with(project_id)

    def test_should_take_the_checkout_through_any_door(self) -> None:
        """A queryset delete — the admin console, a shell — removes the
        row without a view in sight; the checkout still goes."""
        project_id = str(self.project.id)

        with patch(DELAY) as delay, self.captureOnCommitCallbacks(execute=True):
            Project.objects.filter(pk=project_id).delete()

        delay.assert_called_once_with(project_id)

    def test_should_not_queue_until_the_delete_commits(self) -> None:
        """A rolled-back delete must not cost a live project its
        checkout — the hand-off waits for the commit."""
        with patch(DELAY) as delay:
            with self.captureOnCommitCallbacks() as callbacks:
                self.project.delete()
            delay.assert_not_called()
            self.assertEqual(len(callbacks), 1)
