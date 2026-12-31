"""`EventShaping` — the events a message makes, shaped for the developer in the one order that works."""

from __future__ import annotations

from collections.abc import Iterator
from typing import Any

from services.claude_code.server.command_outputs import CommandOutputs
from services.claude_code.server.events import AgentEvent
from services.claude_code.server.task_board import TaskBoard

__all__ = ['EventShaping']


class EventShaping:
    """The task list reads a made task's number off its result before the outputs drop what they do not show. The
    outputs are kept for one reply; the task list for as long as its owner says, a run or a whole session."""

    def __init__(self, tasks: TaskBoard) -> None:
        self._tasks = tasks
        self._outputs = CommandOutputs()

    def of(self, message: Any) -> Iterator[AgentEvent]:
        return map(self._outputs.shape, map(self._tasks.shape, AgentEvent.of(message)))
