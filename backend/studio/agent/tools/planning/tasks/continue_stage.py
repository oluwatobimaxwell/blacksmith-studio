"""`continue_stage` — a Flow ticket's stage whose agent stopped, picked up again where it stopped: the chat's own agent
hands it back to that stage's agent, with what it should know, when a person asks."""

from __future__ import annotations

from typing import ClassVar

from pydantic import Field

from apps.sprints.services import TaskMutationError
from studio.agent.tools.base import Effect, StudioContext, StudioTool, ToolArguments, ToolResult, checked
from studio.agent.tools.planning.support import AuditActor, SprintLookup, TaskPayload

__all__ = ['ContinueStageTool']


class ContinueStageTool(StudioTool):
    name: ClassVar[str] = 'continue_stage'
    description: ClassVar[str] = (
        "Hands a Flow ticket's stage back to its own agent (its tester, say) when that agent stopped before it "
        'finished: it failed, or it handed the ticket back. The agent carries on where it stopped, in the same round, '
        'keeping what is done. `note` is what it should know first, in plain words: what you or the person did '
        'meanwhile, such as cases you ran and what you fixed. Use it when a person asks for the stage to go on or for '
        'its agent to finish.'
    )
    effect = Effect.WRITE

    class Arguments(ToolArguments):
        task_id: str
        note: str = Field(default='', max_length=2000)

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        from apps.sprints.flow.lifecycle.actions.stage_restart import StageRestart
        from apps.sprints.flow.services.flow_block import FlowBlock

        task = SprintLookup.task_for(ctx, args.task_id)
        if task is None:
            return ToolResult.refused('task_not_found', 'No task with that id on this project.')
        if not StageRestart.why_stopped(task):
            return ToolResult.refused(
                'invalid_operation',
                "Nothing to pick up: the stage's agent is at work, finished its part, or this stage has none.",
            )
        try:
            task = FlowBlock().unblock(actor=AuditActor.of(ctx), task=task, note=args.note)
        except TaskMutationError as exc:
            return ToolResult.refused('invalid_operation', str(exc))
        return ToolResult.ok(task=TaskPayload.of(task))
