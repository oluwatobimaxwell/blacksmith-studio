"""`StartTeammate` — the ticket's teammate starts on it as the ticket enters Build: from the board, an automatic pull or
the owner's own start. It works in the owner's chat on the ticket, where the intent and spec were drafted, or in a new
one when there is none. Where a turn is already under way (the owner started it), it waits on that one instead. A
ticket sent back from a check is not started again: `HandBackFindings` briefs it. A teammate that cannot start sends
the ticket back to Specs, with the reason."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.actions.action_refused import ActionRefused
from apps.sprints.flow.lifecycle.actions.action_result import ActionResult
from apps.sprints.flow.lifecycle.actions.base_action import BaseAction
from apps.sprints.flow.lifecycle.moves.flow_step import FlowStep
from apps.sprints.flow.lifecycle.work.ticket_chats import TicketChats
from apps.sprints.flow.lifecycle.work.ticket_workspace import TicketWorkspace
from apps.sprints.models import TaskStatus
from apps.sprints.models.enums.flow_action_kind import FlowActionKind
from apps.sprints.models.enums.flow_role import FlowRole


class StartTeammate(BaseAction):
    kind = FlowActionKind.AGENT
    summary = "Start the AI teammate on the ticket's branch."
    built = True
    done_on_reply = True
    takes_turn = True

    def applies(self, step: FlowStep) -> bool:
        """Not for a ticket sent back from a check: `HandBackFindings` hands its teammate the findings, in its owner's
        chat on it, or starts it here in a new one when they have none."""
        from apps.sprints.flow.lifecycle.stages.on_build.actions.hand_back_findings import HandBackFindings

        return step.source not in HandBackFindings.SENT_BACK_FROM

    def run(self, step: FlowStep) -> ActionResult:
        from apps.sprints.services.chats.task_to_chat import TaskToChat
        from apps.sprints.services.exceptions import TaskMutationError
        from apps.sprints.services.tasks.task_stage_router import TaskStageRouter
        from apps.sprints.utils.enums.project_session_kind import ProjectSessionKind

        task = step.task
        if (waiting := TicketChats.make_room(task, task.assignee_agent_slug, FlowRole.TEAMMATE)) is not None:
            return waiting
        found = TicketWorkspace().find(task)
        try:
            if found is not None:
                chat = TaskToChat().continue_in(chat=found, user=task.assignee_user, task=task, unattended=True)
            else:
                chat = TaskToChat().hand_over(
                    user=task.assignee_user, task=task, kind=ProjectSessionKind.AGENT, unattended=True
                )
        except TaskMutationError as refused:
            TaskStageRouter.move(task, TaskStatus.SPECS)
            raise ActionRefused(f'The teammate could not start: {refused} The ticket went back to Specs.') from refused
        return ActionResult(chat=chat, waiting=True)
