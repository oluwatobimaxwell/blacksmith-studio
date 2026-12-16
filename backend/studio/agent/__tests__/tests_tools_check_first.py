"""Every studio tool runs the base's checks before its own work, so no tool can skip a need or a permission."""

from __future__ import annotations

from django.test import SimpleTestCase

from studio.agent.tools.base import (
    Capability,
    Needs,
    StudioContext,
    Surface,
    ToolRegistry,
)


class ToolsCheckFirstTests(SimpleTestCase):
    def test_should_refuse_in_every_tool_before_its_own_work_when_a_need_is_missing(self) -> None:
        tools = ToolRegistry.tools(list(Capability), Surface.CHAT) + ToolRegistry.tools(list(Capability), Surface.CODE)
        self.assertTrue(tools)
        no_project = StudioContext(user=None, project=None, surface=Surface.CHAT)
        for tool_cls in {tool_cls for tool_cls in tools if tool_cls.needed()}:
            with self.subTest(tool=tool_cls.name):
                result = tool_cls().act(no_project, None)
                self.assertEqual(result.reason, Needs.PROJECT.reason)
