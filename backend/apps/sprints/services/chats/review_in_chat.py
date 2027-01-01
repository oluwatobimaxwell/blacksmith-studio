"""`ReviewInChat` — the reviewer reviews a ticket's pull request in the ticket's own chat, where `CODE_REVIEW_RUNS_IN`
says it should: the chat working the ticket in that pull request, else its owner's chat on it, started when there is
none. It takes its own turn there, so another agent's turn under way waits out first (`TicketChats.make_room`'s rule:
one only waiting between replies is asked to end). It reads the pushed code and posts with `post_review`, whose verdict
records the round and moves the ticket, as a review from the worker does."""

from __future__ import annotations

import logging

from apps.sprints.models import ProjectSession, Task
from apps.sprints.models.enums.flow_role import FlowRole
from apps.sprints.models.enums.review_ask_outcome import ReviewAskOutcome
from apps.sprints.services.chats.reviewer_ask import ReviewerAsk
from apps.sprints.services.runs.stage_turn import StageTurn
from utils.refusal import Refusal

__all__ = ['ReviewInChat']

logger = logging.getLogger(__name__)


class ReviewInChat:
    def ask(self, task: Task) -> ReviewAskOutcome:
        """The reviewer asked in the ticket's chat, unless its turn is there already; `BUSY` while another agent's turn
        is under way there; `NOWHERE`, logged, with no chat to ask in or a chat that refused the turn."""
        from apps.ai.team_duties import TeamDuties
        from apps.sprints.services.chats.project_session_service import ProjectSessionService

        chat = self.chat(task)
        if chat is None:
            logger.warning('review in chat: ticket %s has no chat to review it in', task.pk)
            return ReviewAskOutcome.NOWHERE
        reviewer = TeamDuties.reviewer_slug()
        if (busy := self._busy(chat, reviewer)) is not None:
            return busy
        try:
            ProjectSessionService().send(
                chat,
                author=chat.user,
                body=ReviewerAsk(task).text(),
                ticket=task,
                hands_over=False,
                agent_slug=reviewer,
                turn=StageTurn.reviewer(task, reviewer),
            )
        except Refusal as refused:
            logger.warning('review in chat: chat %s refused the reviewer for ticket %s: %s', chat.pk, task.pk, refused)
            return ReviewAskOutcome.NOWHERE
        return ReviewAskOutcome.ASKED

    @staticmethod
    def _busy(chat: ProjectSession, reviewer: str) -> ReviewAskOutcome | None:
        """None when the chat is free, or the reviewer's own turn there is only waiting between replies, which reads
        this ask next (a new push asked about again); `ASKED` while that turn is mid-reply; `BUSY` while another's is
        (`TicketChats`'s rule, which asks one only waiting between replies to end). Told apart by the part a turn
        plays, not its agent: in Studio one agent plays every part."""
        from apps.sprints.flow.lifecycle.work.ticket_chats import TicketChats
        from apps.sprints.services.runs.task_run_service import TaskRunService

        turn = TaskRunService().live_run_for(chat)
        if turn is None:
            return None
        if TicketChats.reads_next(turn, reviewer, FlowRole.REVIEWER):
            return None
        if StageTurn.part_of(turn) == FlowRole.REVIEWER:
            return ReviewAskOutcome.ASKED
        return ReviewAskOutcome.BUSY

    @staticmethod
    def chat(task: Task) -> ProjectSession | None:
        """The chat working the ticket in its pull request, the latest, else its owner's chat on it, started for it;
        None when neither can be had (no owner, or a teammate that cannot start one)."""
        from apps.sprints.flow.lifecycle.actions.action_refused import ActionRefused
        from apps.sprints.flow.lifecycle.work.ticket_workspace import TicketWorkspace
        from apps.sprints.services.chats.chat_review import ChatReview

        found = ChatReview.chats_on(task).first()
        if found is not None:
            return found
        try:
            return TicketWorkspace().chat(task)
        except (ActionRefused, Refusal):
            return None
