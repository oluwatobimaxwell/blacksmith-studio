"""A ticket's code searched: its branch once the clone has it, the default branch before."""

from __future__ import annotations

from pathlib import Path
from types import SimpleNamespace
from unittest.mock import Mock, patch

from django.test import SimpleTestCase

from apps.github.services.task_branch_search import TaskBranchSearch
from apps.projects.services.codebase_file_service import CodebaseReadError
from apps.projects.services.codebase_search import CodebaseSearch, SearchResults
from apps.sprints.models import Task

RESOLVE = 'apps.projects.services.codebase_locator.CodebaseLocator.resolve'


def _task(branch: str):
    """A ticket, as far as the search reads one: its branch and its project."""
    return Mock(spec=Task, github_branch=branch, sprint=SimpleNamespace(project=SimpleNamespace()))


class TaskBranchSearchTests(SimpleTestCase):
    def setUp(self) -> None:
        # No sandbox running: the clone answers, as these are about.
        machine = patch('apps.sandboxes.services.SandboxCode.search', return_value=None)
        machine.start()
        self.addCleanup(machine.stop)

    def test_should_search_the_sandbox_while_one_is_running(self) -> None:
        found = SearchResults(query='page', total=1)
        with patch('apps.sandboxes.services.SandboxCode.search', return_value=found), patch(RESOLVE) as clone:
            result = TaskBranchSearch().search(_task('feat/a'), SimpleNamespace(), 'page')

        self.assertEqual((result.scope, result.total), ('machine', 1))
        clone.assert_not_called()

    def run_search(self, branch: str, *, has_branch: bool):
        searched: list[str] = []

        def search(_self, ref, query, **flags):
            searched.append(ref)
            return SearchResults(query=query)

        with patch(RESOLVE, return_value=Path('/workspace/p')), \
                patch.object(CodebaseSearch, 'has_ref', return_value=has_branch), \
                patch.object(CodebaseSearch, 'search', search):
            result = TaskBranchSearch().search(_task(branch), SimpleNamespace(), 'page')
        return result, searched

    def test_should_search_the_tickets_branch_once_the_clone_has_it(self) -> None:
        result, searched = self.run_search('feat/limits', has_branch=True)

        self.assertEqual((result.scope, searched), ('branch', ['refs/remotes/origin/feat/limits']))

    def test_should_search_the_default_branch_before_the_ticket_has_one(self) -> None:
        for branch, has_branch in (('', False), ('feat/new', False)):
            with self.subTest(branch=branch):
                result, searched = self.run_search(branch, has_branch=has_branch)
                self.assertEqual((result.scope, searched), ('default_branch', ['HEAD']))

    def test_should_say_why_when_there_is_no_clone_to_search(self) -> None:
        from apps.projects.services.codebase_unavailable import CodebaseUnavailable

        unavailable = CodebaseUnavailable(reason='sandbox_not_built_yet', message='Not cloned yet.')
        with patch(RESOLVE, return_value=unavailable), self.assertRaises(CodebaseReadError) as caught:
            TaskBranchSearch().search(_task('x'), SimpleNamespace(), 'page')

        self.assertEqual(caught.exception.reason, 'sandbox_not_built_yet')
