"""`SessionTickets` — the tickets a codebase chat works: handed to it from its composer, or the one it was started
for, each recorded on it and moved to In progress, given the chat's pull request once it has one, and closed when it
merges."""

from __future__ import annotations

import logging
from typing import Sequence

from django.db import transaction
from django.db.models import QuerySet

from apps.sprints.flow.services import FlowEntry, FlowMode
from apps.sprints.models import ProjectSession, SessionTicket, Task, TaskMessage, TaskStatus
from apps.sprints.services.actor import ActorContext
from apps.sprints.services.chats.project_session_service import ProjectSessionService
from apps.sprints.services.chats.session_ticket_events import SessionTicketEvents
from apps.sprints.services.chats.ticket_brief import TicketBrief
from apps.sprints.services.chats.ticket_claim import TicketClaim
from apps.sprints.services.exceptions import TaskMutationError
from apps.sprints.services.tasks.task_service import TaskService

__all__ = ['SessionTickets']

logger = logging.getLogger(__name__)


class SessionTickets:
    def __init__(
        self,
        sessions: ProjectSessionService | None = None,
        claim: TicketClaim | None = None,
        tasks: TaskService | None = None,
    ) -> None:
        self._sessions = sessions or ProjectSessionService()
        self._claim = claim or TicketClaim()
        self._tasks = tasks or TaskService()

    @staticmethod
    def of(session: ProjectSession) -> QuerySet[SessionTicket]:
        """The chat's tickets, in the order they were handed to it."""
        return SessionTicket.objects.filter(session=session).select_related('task', 'session')

    def hand_in(
        self, *, session: ProjectSession, user, task: Task, note: str = '', upload_ids: Sequence[str] = ()
    ) -> TaskMessage:
        """The ticket worked in this chat: claimed, recorded on it, its brief and what the person added sent as their
        message, with the files uploaded for it."""
        with transaction.atomic():
            FlowEntry.lock(task)
            task = self._claim.of(user, task)
            self.admit(task, user)
            message = self._sessions.send(
                session,
                author=user,
                body=TicketBrief.of(task, note),
                upload_ids=upload_ids,
                ticket=task,
            )
            self.record(session=session, task=task, user=user)
        return message

    def record(self, *, session: ProjectSession, task: Task, user) -> SessionTicket:
        """The ticket on the chat, once, given the chat's branch and pull request where it has them, and moved to In
        progress when it was waiting to be started. On Flow it is pulled into Build first: a ticket that may not enter
        is refused before the chat takes it."""
        self.admit(task, user)
        ticket = self.attach(session=session, task=task, user=user)
        self._give_work(ticket.task, session, ActorContext(user=user))
        self._start(ticket.task, user)
        return ticket

    @staticmethod
    def attach(*, session: ProjectSession, task: Task, user) -> SessionTicket:
        """The ticket on the chat, once, and nothing else: it stays where it is on the board. For work on a ticket
        before it is built, such as Flow's planning agent drafting its intent and spec."""
        ticket, added = SessionTicket.objects.get_or_create(session=session, task=task, defaults={'added_by': user})
        if added:
            SessionTicketEvents.changed(session)
        return ticket

    def carry_branch(self, *, session: ProjectSession, actor: ActorContext) -> None:
        """The branch the chat pushed to, on each of its tickets, so they show where their work is."""
        for ticket in self.of(session):
            self._give_work(ticket.task, session, actor)

    def link_pull_request(self, *, session: ProjectSession, actor: ActorContext) -> None:
        """The chat's pull request on each of its tickets. They stay where they are: the developer sends it for review
        when they choose, by asking the agent or from the pull request's card (`ChatReview.again`)."""
        for ticket in self.of(session):
            self._give_work(ticket.task, session, actor)

    def carried(self, session: ProjectSession) -> list[Task]:
        """The chat's open tickets its pull request carries: not those that went out in a pull request of their own."""
        open_tickets = self.of(session).exclude(task__status__in=(TaskStatus.DONE, TaskStatus.CANCELLED))
        tasks = [ticket.task for ticket in open_tickets.select_related('task__sprint__project')]
        return [task for task in tasks if not self.has_own_pull_request(task, session)]

    def close_for_merge(self, session: ProjectSession, actor: ActorContext) -> None:
        """Before the chat's pull request merges from the app: each Flow ticket it carries closes by every rule closing
        has, under the board's lock (`TaskMutationError` when one refuses, so nothing merges); sprint tickets close as
        they always have once it merged."""
        for task in self.carried(session):
            if FlowMode.applies(task.sprint.project):
                self._tasks.set_task_status(actor=actor, task=task, status=TaskStatus.DONE, merging=True)
        self.close_merged(session)

    def close_merged(self, session: ProjectSession) -> None:
        """The chat's pull request merged: each ticket it carried still open closes, as work moving on by itself. Never
        raises: the merge has happened whatever a ticket's checks say."""
        from apps.sprints.services.tasks.task_stage_router import TaskStageRouter

        for task in self.carried(session):
            try:
                TaskStageRouter.move(task, TaskStatus.DONE)
            except Exception:
                logger.exception('session tickets: could not close %s after %s merged', task.pk, session.pk)

    def ticket(self, session: ProjectSession, code: str) -> Task | None:
        """The chat's ticket by its code, any case; None when the chat works no ticket by that code."""
        found = self.of(session).filter(task__code__iexact=code.strip()).select_related('task__sprint__project').first()
        return found.task if found else None

    def ticket_by_id(self, session: ProjectSession, task_id) -> Task | None:
        """The chat's ticket by its id; None when the chat works no such ticket."""
        found = self.of(session).filter(task_id=task_id).select_related('task').first()
        return found.task if found else None

    @staticmethod
    def has_own_pull_request(task: Task, session: ProjectSession) -> bool:
        """The ticket went out in a pull request of its own, not the chat's."""
        return bool(task.github_pr_number) and task.github_pr_number != session.github_pr_number

    def _give_work(self, task: Task, session: ProjectSession, actor: ActorContext) -> Task:
        """The chat's branch and pull request on the ticket, those the chat has: the one place a ticket is told them.
        A ticket with a pull request of its own keeps its branch and pull request."""
        if self.has_own_pull_request(task, session):
            return task
        return self._tasks.update_task(
            actor=actor,
            task=task,
            github_branch=session.branch or None,
            github_pr_number=session.github_pr_number,
            github_pr_url=session.github_pr_url or None,
        )

    @transaction.atomic
    def admit(self, task: Task, user) -> None:
        """On Flow: a ticket in Specs moves into Build, as any move does, so its limit and rules hold and a refusal
        stops the hand-over. Anywhere else code may not be written, it is refused. Called before a chat is started or
        sent to, so a refusal touches nothing."""
        if not FlowMode.applies(task.sprint.project):
            return
        FlowEntry.lock(task)
        if task.status == TaskStatus.SPECS:
            self._tasks.set_task_status(actor=ActorContext(user=user), task=task, status=TaskStatus.BUILD)
            return
        FlowEntry.require_buildable(task)

    def _start(self, task: Task, user) -> None:
        """Moved as anyone moves it, so the board's rules hold; a move they refuse leaves the ticket where it is."""
        if task.status != TaskStatus.TODO:
            return
        try:
            self._tasks.set_task_status(actor=ActorContext(user=user), task=task, status=TaskStatus.IN_PROGRESS)
        except TaskMutationError as refused:
            logger.info('Ticket %s handed to session stays %s: %s', task.pk, task.status, refused)
