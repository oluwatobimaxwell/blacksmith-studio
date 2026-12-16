"""The registry: a tool's capability is the folder it sits in."""

from __future__ import annotations

from abc import abstractmethod
from types import SimpleNamespace

from django.test import SimpleTestCase

from studio.agent.tools.base import (
    Capability,
    StudioContext,
    StudioTool,
    Surface,
    ToolRegistry,
    ToolResult,
    checked,
)


class ToolRegistryTests(SimpleTestCase):
    def test_should_take_a_tools_capability_from_its_folder(self) -> None:
        self.assertEqual(ToolRegistry.capability_of('studio.agent.tools.planning.read_sprints'), Capability.PLANNING)
        self.assertEqual(ToolRegistry.capability_of('studio.agent.tools.github.ci.ci_report'), Capability.GITHUB)

    def test_should_give_no_capability_outside_the_capability_folders(self) -> None:
        for module in ('studio.agent.tools.base.studio_tool', 'studio.agent.tools.planning.__tests__.tests_x', 'apps.ai.tool'):
            self.assertIsNone(ToolRegistry.capability_of(module), module)

    def test_should_run_a_tool_s_shared_base_first_and_register_only_the_tool(self) -> None:
        class _SharedBase(StudioTool):
            __module__ = 'studio.agent.tools.planning.support.shared_base'

            @abstractmethod
            @checked
            def act(self, ctx, args, found) -> ToolResult:
                return ToolResult.ok(found='the shared part')

        class _Concrete(_SharedBase):
            __module__ = 'studio.agent.tools.planning.concrete'
            name = 'concrete_from_shared'

            @checked
            def act(self, ctx, args, found) -> ToolResult:
                return ToolResult.ok(said=f"{found.data['found']}, then its own")

        self.addCleanup(ToolRegistry._tools.pop, 'concrete_from_shared', None)
        self.assertNotIn(_SharedBase, ToolRegistry._tools.values())
        self.assertIs(ToolRegistry._tools.get('concrete_from_shared'), _Concrete)
        with_project = StudioContext(user=None, project=SimpleNamespace(id=1), surface=Surface.CHAT)
        self.assertEqual(_Concrete().act(with_project, None).data, {'said': 'the shared part, then its own'})
        refused = _Concrete().act(StudioContext(user=None, project=None, surface=Surface.CHAT), None)
        self.assertEqual(refused.reason, 'no_project')

    def test_should_refuse_a_tool_that_names_itself_but_leaves_act_to_write(self) -> None:
        class _SharedBase(StudioTool):
            __module__ = 'studio.agent.tools.planning.support.shared_base'

            @abstractmethod
            @checked
            def act(self, ctx, args, found) -> ToolResult:
                return ToolResult.ok()

        with self.assertRaisesMessage(TypeError, 'does not implement `act`'):
            class _Unfinished(_SharedBase):  # noqa: F841
                __module__ = 'studio.agent.tools.planning.unfinished'
                name = 'unfinished'

    def test_should_refuse_a_tool_whose_act_is_not_checked(self) -> None:
        with self.assertRaisesMessage(TypeError, 'is not `@checked`'):
            class _Unchecked(StudioTool):  # noqa: F841
                __module__ = 'studio.agent.tools.planning.unchecked'
                name = 'unchecked'

                def act(self, ctx, args) -> ToolResult:
                    return ToolResult.ok()

    def test_should_leave_out_a_shared_base_that_names_no_tool(self) -> None:
        class _SharedWriter(StudioTool):
            __module__ = 'studio.agent.tools.writing.support.shared_writer'

            @checked
            def act(self, ctx, args, found):
                return ToolResult.ok()

        self.assertNotIn(_SharedWriter, ToolRegistry._tools.values())
