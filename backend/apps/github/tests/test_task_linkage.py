from __future__ import annotations

from rest_framework.test import APITestCase

from apps.github.services.task_linkage import TaskLinkage

from apps.github.tests._factories import make_project, make_sprint, make_task, make_user


class TaskLinkageTests(APITestCase):
    def setUp(self) -> None:
        self.project = make_project()
        sprint = make_sprint(self.project, code='TXN')
        self.task = make_task(sprint, code='TXN-001', title='Add button')

    def test_matches_code_at_branch_prefix(self) -> None:
        self.assertEqual(TaskLinkage.resolve_by_branch('TXN-001-add-button', project=self.project), self.task)

    def test_matches_bare_code(self) -> None:
        self.assertEqual(TaskLinkage.resolve_by_branch('TXN-001', project=self.project), self.task)

    def test_no_match_returns_none(self) -> None:
        self.assertIsNone(TaskLinkage.resolve_by_branch('feature/just-a-thing', project=self.project))

    def test_empty_returns_none(self) -> None:
        self.assertIsNone(TaskLinkage.resolve_by_branch('', project=self.project))

    def test_unknown_code_returns_none(self) -> None:
        self.assertIsNone(TaskLinkage.resolve_by_branch('OTHER-001-x', project=self.project))

    def test_matches_a_teammates_branch(self) -> None:
        """A teammate names it `feat/<code>-<title>`, in lower case."""
        self.assertEqual(
            TaskLinkage.resolve_by_branch('feat/txn-001-add-button', project=self.project), self.task,
        )

    def test_ignores_the_same_code_in_another_project(self) -> None:
        other = make_project(make_user(email='other@example.com'))
        make_task(make_sprint(other, code='TXN'), code='TXN-001', title='Elsewhere')

        self.assertEqual(TaskLinkage.resolve_by_branch('TXN-001', project=self.project), self.task)
        self.assertNotEqual(TaskLinkage.resolve_by_branch('TXN-001', project=other), self.task)
