"""The studio agent: its own persona, prompt and tools."""

from __future__ import annotations

from django.test import SimpleTestCase, TestCase

from apps.ai.__tests__._writing_chat import WritingChat
from apps.ai.framework.channel import Channel
from apps.ai.framework.context import AgentContext
from apps.sprints.models import SprintStatus
from apps.sprints.services.__tests__._factories import (
    seed_project,
    seed_sprint,
    seed_user,
)
from studio.agent import StudioAgent
from studio.agent.bridge import FrameworkTool
from studio.agent.prompts.studio_prompt_builder import StudioPromptBuilder
from studio.agent.tools.base import StudioTool


class StudioAgentTests(SimpleTestCase):
    def test_should_be_shown_as_agent(self) -> None:
        self.assertEqual(StudioAgent().display_name, 'Agent')

    def test_should_offer_only_studio_tools(self) -> None:
        tools = StudioAgent().tool_classes_for(Channel.CHAT)
        self.assertTrue(tools)
        self.assertTrue(all(issubclass(tool_cls, FrameworkTool) and issubclass(tool_cls.studio_tool, StudioTool) for tool_cls in tools), tools)

class StudioPromptTests(TestCase):
    def test_should_add_how_to_write_the_plan_open_beside_the_chat(self) -> None:
        owner = seed_user()
        project = seed_project(owner)
        sprint = seed_sprint(project, status=SprintStatus.ACTIVE)
        chat = WritingChat.sent_from(owner, project, {'kind': 'sprint_writing', 'sprint': str(sprint.pk)})

        prompt = StudioPromptBuilder().build(AgentContext(user=owner, project=project, conversation=chat))

        self.assertIn('You are the agent in Blacksmith Studio', prompt)
        self.assertIn('add_task', prompt)

    def test_should_leave_the_writing_guide_out_away_from_an_editor(self) -> None:
        owner = seed_user()
        prompt = StudioPromptBuilder().build(AgentContext(user=owner, project=seed_project(owner)))

        self.assertNotIn('add_task', prompt)
