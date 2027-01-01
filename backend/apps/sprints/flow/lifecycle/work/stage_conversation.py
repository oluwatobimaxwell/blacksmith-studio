"""`StageConversation` — a person talking with a stage's agent in the ticket's chat while its part is open. A turn their
messages start is that agent's, carrying what Flow asked of the part, so its stage's tools still act for it. Its part
does not end when it replies to them, nor when its session closes: it waits for them, and ends as any part does, once
the ticket moves on or is handed back (`StageAgentAction`)."""

from __future__ import annotations

from typing import TYPE_CHECKING

from apps.sprints.models import FlowActionRun, TaskMessage
from apps.sprints.utils.enums import TaskRunKind
from apps.sprints.services.runs.stage_turn import StageTurn

if TYPE_CHECKING:
    from apps.sprints.flow.lifecycle.stages.common.actions.stage_agent_action import StageAgentAction
    from apps.sprints.models import ProjectSession, TaskRun
    from apps.sprints.services.runs.task_run_service import TaskRunService


class StageConversation:
    @staticmethod
    def open_part(session_id) -> tuple[FlowActionRun, StageAgentAction] | None:
        """The stage part waiting on its agent in this chat, with its action, or None when no stage agent is at work
        there (only the chat's own agent)."""
        from apps.sprints.flow.lifecycle.stages.common.actions.stage_agent_action import StageAgentAction
        from apps.sprints.flow.lifecycle.stages.stage_registry import StageRegistry

        for run in FlowActionRun.waiting_on_agent().filter(chat_id=session_id, report_status='').order_by('-created_at'):
            action = StageRegistry.action_of(run)
            if isinstance(action, StageAgentAction):
                return run, action
        return None

    @staticmethod
    def brief(session_id, role: str) -> TaskMessage | None:
        """What Flow last asked the `role` to do in this chat."""
        briefs = TaskMessage.objects.filter(session_id=session_id, flow__role=role).exclude(flow__reports=True)
        return briefs.order_by('-created_at').first()

    @classmethod
    def is_talking(cls, session_id, role: str) -> bool:
        """Whether a person has written in this chat since Flow last asked the `role` to do its part."""
        brief = cls.brief(session_id, role)
        if brief is None:
            return False
        said = TaskMessage.objects.filter(session_id=session_id, created_at__gt=brief.created_at, flow={})
        return said.exclude(author__isnull=True).exists()

    @classmethod
    def queue_turn(cls, session: ProjectSession, runs: TaskRunService, agent_slug: str) -> TaskRun:
        """The turn a person's messages start in this chat: the open stage part's agent's, with what Flow asked of
        it, or else `agent_slug`'s, the chat's own."""
        found = cls.open_part(session.pk)
        if found is None:
            return runs.queue(session, TaskRunKind.TURN, agent_slug=agent_slug)
        part, action = found
        brief = cls.brief(session.pk, action.who)
        asked = StageTurn.record(brief.flow, part.task) if brief is not None else {}
        return runs.queue(session, TaskRunKind.TURN, agent_slug=action.agent_slug(), flow=asked)
