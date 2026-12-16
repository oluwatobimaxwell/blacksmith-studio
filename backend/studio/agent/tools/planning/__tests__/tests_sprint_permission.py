"""Only someone who may plan the project's sprints can have the agent change them."""

from __future__ import annotations

from django.test import TestCase

from apps.ai.framework.context import AgentContext
from apps.sprints.__tests__.factories import make_project, make_sprint, make_user
from apps.sprints.models import SprintStatus
from studio.agent.bridge import ChatContext
from studio.agent.tools.planning.sprints.archive_sprint import ArchiveSprintTool
from studio.agent.tools.planning.sprints.read_sprint import ReadSprintTool
from studio.agent.tools.planning.tasks.add_task import AddTaskTool


class SprintPermissionTests(TestCase):
    def setUp(self) -> None:
        self.owner = make_user('owner@example.com')
        self.project = make_project(self.owner)
        self.sprint = make_sprint(self.project)

    def archive(self, user):
        ctx = ChatContext.of(AgentContext(user=user, project=self.project))
        return ArchiveSprintTool().call(ctx, {'sprint_id': str(self.sprint.id)})

    def test_should_refuse_someone_who_may_not_plan_sprints(self) -> None:
        result = self.archive(make_user('outsider@example.com'))

        self.assertEqual(result.reason, 'not_allowed')
        self.sprint.refresh_from_db()
        self.assertEqual(self.sprint.status, SprintStatus.ACTIVE)

    def test_should_let_the_project_owner_change_the_sprint(self) -> None:
        self.assertTrue(self.archive(self.owner).is_ok)

    def test_should_leave_reading_and_everyday_task_writes_to_everyone(self) -> None:
        self.assertEqual(ReadSprintTool.permissions, [])
        self.assertEqual(AddTaskTool.permissions, [])
