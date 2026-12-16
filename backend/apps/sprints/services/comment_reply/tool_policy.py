from __future__ import annotations

from typing import TYPE_CHECKING

from apps.ai.framework.channel import Channel
from studio.agent.bridge import FrameworkTool
from studio.agent.tools.planning.tasks.assign_task import AssignTaskTool
from studio.agent.tools.planning.tasks.flag_task_blocker import FlagTaskBlockerTool
from studio.agent.tools.planning.tasks.set_task_status import SetTaskStatusTool
from studio.agent.tools.planning.tasks.update_task import UpdateTaskTool
from utils.by_mode import ByMode

if TYPE_CHECKING:
    from apps.ai.framework.agent import BaseAgent
    from apps.ai.framework.tool import Tool

    from apps.sprints.models import Sprint


COMMENT_THREAD_WRITE_TOOLS: list[type['Tool']] = [
    FrameworkTool.of(tool) for tool in (SetTaskStatusTool, AssignTaskTool, UpdateTaskTool, FlagTaskBlockerTool)
]


class CommentThreadToolPolicy:
    """Decides which tools an agent gets when replying inside a task
    comment thread.

    Read tools are always available. Write tools (anything marked
    `is_write = True`) are stripped from the agent's own toolset for
    non-sprint-members so mentioned-only agents can engage but not
    mutate state. Sprint members additionally receive the curated
    `COMMENT_THREAD_WRITE_TOOLS` bundle (task-scoped writes only —
    sprint-lifecycle writes intentionally aren't surfaced here even
    for members)."""

    def __init__(
        self,
        *,
        write_tools: list[type['Tool']] | None = None,
    ) -> None:
        self._write_tools = list(
            write_tools if write_tools is not None else COMMENT_THREAD_WRITE_TOOLS
        )

    def tools_for(
        self,
        agent: 'BaseAgent',
        *,
        slug: str,
        sprint: 'Sprint | None',
    ) -> list['Tool']:
        is_member = self._agent_can_write(sprint, slug)
        mode = ByMode.mode_of(sprint.project if sprint is not None else None)
        out: list['Tool'] = []
        seen: set[str] = set()

        for cls in agent.toolset_for(None):
            if not cls.serves_mode(mode):
                continue
            tool = cls()
            if Channel.CHAT not in tool.channels or tool.name in seen:
                continue
            if tool.is_write and not is_member:
                continue
            seen.add(tool.name)
            out.append(tool)

        if not is_member:
            return out

        for cls in self._write_tools:
            tool = cls()
            if Channel.CHAT not in tool.channels:
                continue
            if tool.name in seen:
                continue
            seen.add(tool.name)
            out.append(tool)
        return out

    @staticmethod
    def _agent_can_write(sprint: 'Sprint | None', slug: str) -> bool:
        if sprint is None or not slug:
            return False
        return sprint.members.filter(agent_slug=slug).exists()
