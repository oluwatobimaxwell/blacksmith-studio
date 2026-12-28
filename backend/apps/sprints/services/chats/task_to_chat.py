"""`TaskToChat` — a ticket dropped on a person's chats: theirs to own when nobody does, a teammate picked for it when
none is on it, and handed to a new chat of the kind it was dropped on with the ticket as its brief, and recorded on it."""

from __future__ import annotations

from typing import Sequence

from django.db import transaction

from apps.sprints.flow.services import FlowEntry
from apps.sprints.services.runs.stage_turn import StageTurn
from apps.sprints.models import ProjectSession, Task
from apps.sprints.services.chats.project_session_service import ProjectSessionService
from apps.sprints.services.chats.session_tickets import SessionTickets
from apps.sprints.services.chats.ticket_brief import TicketBrief
from apps.sprints.services.chats.ticket_claim import TicketClaim

__all__ = ['TaskToChat']


class TaskToChat:
    def __init__(
        self,
        sessions: ProjectSessionService | None = None,
        claim: TicketClaim | None = None,
        tickets: SessionTickets | None = None,
    ) -> None:
        self._sessions = sessions or ProjectSessionService()
        self._claim = claim or TicketClaim()
        self._tickets = tickets or SessionTickets(sessions=self._sessions, claim=self._claim)

    def hand_over(
        self, *, user, task: Task, kind: str, note: str = '', upload_ids: Sequence[str] = (), unattended: bool = False
    ) -> ProjectSession:
        """The ticket worked in a new chat of `kind` by its teammate, or by the kind's own where none can be put on it,
        with what the person added and the files they sent, uploaded for the ticket."""
        # One change: a ticket Flow refuses is not claimed, and no chat is started or ended for it.
        with transaction.atomic():
            FlowEntry.lock(task)
            task = self._claim.of(user, task)
            self._tickets.admit(task, user)
            session = self._sessions.hand_over(
                task.sprint.project,
                user,
                task.assignee_agent_slug or '',
                TicketBrief.of(task, note),
                kind=kind,
                upload_ids=upload_ids,
                ticket=task,
                unattended=unattended,
            )
            self._tickets.record(session=session, task=task, user=user)
        return session

    def continue_in(self, *, chat: ProjectSession, user, task: Task, unattended: bool = False) -> ProjectSession:
        """The ticket worked by its teammate in a chat it already has, such as the one its intent and spec were drafted
        in, so its work goes on in the same sandbox. `unattended`: Flow started it, so the turn works unattended."""
        with transaction.atomic():
            FlowEntry.lock(task)
            task = self._claim.of(user, task)
            self._tickets.admit(task, user)
            self._sessions.send(
                chat,
                author=user,
                body=TicketBrief.of(task, ''),
                ticket=task,
                agent_slug=task.assignee_agent_slug or chat.agent_slug,
                turn=StageTurn.teammate(task, task.assignee_agent_slug or chat.agent_slug) if unattended else None,
            )
            self._tickets.record(session=chat, task=task, user=user)
        return chat
