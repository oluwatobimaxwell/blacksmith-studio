"""Closing work with no pull request takes a note."""

from __future__ import annotations

from django.test import TestCase

from apps.sprints.__tests__.factories import make_project, make_sprint, make_task, make_user
from apps.sprints.models import TaskStatus
from studio.agent.tools.base import StudioContext, Surface
from studio.agent.tools.planning.tasks.set_task_status import SetTaskStatusTool


class SetTaskStatusTests(TestCase):
    def setUp(self) -> None:
        self.owner = make_user('owner@example.com')
        self.project = make_project(self.owner)
        self.task = make_task(make_sprint(self.project), status=TaskStatus.IN_PROGRESS)

    def test_should_close_a_task_with_no_pull_request_with_the_note_it_was_given(self) -> None:
        ctx = StudioContext(user=self.owner, project=self.project, surface=Surface.CODE)

        refused = SetTaskStatusTool().call(ctx, {'task_id': str(self.task.id), 'status': TaskStatus.DONE})
        closed = SetTaskStatusTool().call(
            ctx, {'task_id': str(self.task.id), 'status': TaskStatus.DONE, 'completion_note': 'Already on main, with tests.'},
        )

        self.assertEqual(refused.reason, 'invalid_operation')
        self.assertFalse(closed.reason)
        self.task.refresh_from_db()
        self.assertEqual(self.task.status, TaskStatus.DONE)
        self.assertEqual(self.task.completion_note, 'Already on main, with tests.')
