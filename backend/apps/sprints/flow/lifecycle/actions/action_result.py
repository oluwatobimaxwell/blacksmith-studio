"""`ActionResult` — what an action did: the chat an agent works in, whether its run waits for that agent's turn to end,
and a sentence for the person."""

from __future__ import annotations

from dataclasses import dataclass

from apps.sprints.models import ProjectSession


@dataclass(frozen=True)
class ActionResult:
    chat: ProjectSession | None = None
    #: The run stays running until the chat's turn ends (`FlowAgentRuns`), so the lifecycle shows the agent at work.
    waiting: bool = False
    #: Waiting on a turn that is not the action's own, such as the teammate's stopping: when it ends, `run` again.
    waits_out: bool = False
    message: str = ''
