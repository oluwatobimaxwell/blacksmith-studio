"""A push makes the clones of its repository fetch again."""

from __future__ import annotations

import tempfile
from pathlib import Path
from unittest.mock import patch

from django.test import TestCase

from apps.projects.services.checkout_refresh import CheckoutRefresh


class CheckoutRefreshTests(TestCase):
    def test_should_fetch_only_the_projects_on_the_repository_that_have_a_clone(self) -> None:
        from apps.projects.models import Project

        with tempfile.TemporaryDirectory() as root, \
                patch('services.developer.ProjectSandboxDev.checkout_for', side_effect=lambda pk: Path(root) / str(pk)), \
                patch('apps.ai.tasks.refresh_codebase.run_codebase_refresh.delay') as delay, \
                patch.object(Project.objects, 'filter') as projects:
            (Path(root) / 'cloned' / '.git').mkdir(parents=True)
            projects.return_value.values_list.return_value = ['cloned', 'not-cloned']

            asked = CheckoutRefresh().on_push('Acme/App')

        projects.assert_called_once_with(repo_full_name__iexact='Acme/App')
        delay.assert_called_once_with('cloned')
        self.assertEqual(asked, 1)

    def test_should_ask_nothing_for_a_push_with_no_repository(self) -> None:
        self.assertEqual(CheckoutRefresh().on_push(''), 0)
