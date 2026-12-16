from __future__ import annotations

from django.test import TestCase

from apps.ai.agent_slugs import AgentSlug
from studio.agent import StudioAgent
from studio.agent.tools.planning.tasks.assign_task import AssignTaskTool
from studio.agent.tools.planning.tasks.set_task_status import SetTaskStatusTool

from apps.sprints.__tests__.factories import (
    make_comment,
    make_project,
    make_sprint,
    make_task,
    make_user,
)
from utils.by_mode import ByMode

from apps.sprints.services.comment_reply.tool_policy import CommentThreadToolPolicy


class CommentThreadToolPolicyTests(TestCase):
    def setUp(self) -> None:
        self.user = make_user()
        self.policy = CommentThreadToolPolicy()

    def _names(self, tools) -> set[str]:
        return {t.name for t in tools}

    def test_sprint_member_agents_get_write_tools(self) -> None:
        sprint = make_sprint(make_project(self.user), agent_slugs=[AgentSlug.AGENT])
        task = make_task(sprint)
        agent = StudioAgent()
        tools = self.policy.tools_for(agent, slug=AgentSlug.AGENT, sprint=task.sprint)
        names = self._names(tools)
        self.assertIn(SetTaskStatusTool.name, names)
        self.assertIn(AssignTaskTool.name, names)

    def test_non_member_agents_get_no_write_tools(self) -> None:
        sprint = make_sprint(make_project(self.user))  # no agent members
        task = make_task(sprint)
        agent = StudioAgent()
        tools = self.policy.tools_for(agent, slug=AgentSlug.AGENT, sprint=task.sprint)
        names = self._names(tools)
        self.assertNotIn(SetTaskStatusTool.name, names)
        self.assertNotIn(AssignTaskTool.name, names)

    def test_sprint_member_includes_all_read_tools(self) -> None:
        sprint = make_sprint(make_project(self.user), agent_slugs=[AgentSlug.AGENT])
        task = make_task(sprint)
        agent = StudioAgent()
        mode = ByMode.mode_of(sprint.project)
        agent_tool_names = {cls().name for cls in agent.toolset_for(None) if cls.serves_mode(mode)}
        tools = self.policy.tools_for(agent, slug=AgentSlug.AGENT, sprint=task.sprint)
        names = self._names(tools)
        self.assertTrue(agent_tool_names.issubset(names))

    def test_should_skip_when_sprint_is_none(self) -> None:
        agent = StudioAgent()
        tools = self.policy.tools_for(agent, slug=AgentSlug.AGENT, sprint=None)
        self.assertNotIn(SetTaskStatusTool.name, self._names(tools))

    def test_should_not_duplicate_when_write_tool_already_on_agent(self) -> None:
        sprint = make_sprint(make_project(self.user), agent_slugs=[AgentSlug.AGENT])
        task = make_task(sprint)
        agent = StudioAgent()
        tools = self.policy.tools_for(agent, slug=AgentSlug.AGENT, sprint=task.sprint)
        names = [t.name for t in tools]
        self.assertEqual(names.count(SetTaskStatusTool.name), 1)

    def test_unused_self_only(self) -> None:
        # Smoke: builder doesn't crash with a comment-shaped task either.
        sprint = make_sprint(make_project(self.user), agent_slugs=[AgentSlug.AGENT])
        task = make_task(sprint)
        make_comment(task, body='ping', author=self.user)
        agent = StudioAgent()
        self.assertTrue(self.policy.tools_for(
            agent, slug=AgentSlug.AGENT, sprint=task.sprint,
        ))
