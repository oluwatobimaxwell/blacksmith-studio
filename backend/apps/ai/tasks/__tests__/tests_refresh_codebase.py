"""A clone brought current after a push tells the project's tabs, so what they read off it is read again."""

from __future__ import annotations

import tempfile
from pathlib import Path
from unittest.mock import MagicMock, patch

from django.test import SimpleTestCase

from apps.ai.tasks.refresh_codebase import run_codebase_refresh


class RunCodebaseRefreshTests(SimpleTestCase):
    def _run(self, *, head_sha: str) -> tuple[bool, MagicMock]:
        project = MagicMock(pk='p1')
        with tempfile.TemporaryDirectory() as root, \
                patch('apps.projects.models.Project.objects.filter') as projects, \
                patch('services.developer.ProjectSandboxDev.checkout_for', return_value=Path(root)), \
                patch('services.developer.ProjectSandboxDev.sync', return_value=head_sha), \
                patch('services.developer.ProjectSandboxDev.__init__', return_value=None), \
                patch('apps.projects.services.codebase_events.CodebaseEvents.snapshot_changed') as announced:
            (Path(root) / '.git').mkdir()
            projects.return_value.first.return_value = project
            refreshed = run_codebase_refresh.run('p1')
        return refreshed, announced

    def test_should_announce_the_checkout_once_it_is_current(self) -> None:
        refreshed, announced = self._run(head_sha='abc123')

        self.assertTrue(refreshed)
        announced.assert_called_once_with('p1')

    def test_should_announce_nothing_while_another_job_holds_the_checkout(self) -> None:
        refreshed, announced = self._run(head_sha='')

        self.assertFalse(refreshed)
        announced.assert_not_called()
