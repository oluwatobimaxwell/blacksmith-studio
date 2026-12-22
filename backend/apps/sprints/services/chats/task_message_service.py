"""`TaskMessageService` — the ticket's chat with its teammate.

A message reaches the turn that is running, through its inbox, or starts
the next turn, which reads it as it begins.
"""

from __future__ import annotations

import logging
from typing import Sequence

from django.db import transaction
from django.db.models import Q, QuerySet
from django.utils import timezone

from apps.uploads.enums import UploadPurpose

from apps.sprints.models import Task, TaskChat, TaskMessage, TaskMessageAttachment, TaskRun
from apps.sprints.utils.subject_ids import chat_ids_of, live_ids, project_id_of, runs_of
from apps.sprints.services.chats.chat_privacy import ChatPrivacy
from apps.sprints.services.chats.task_chats import TaskChats
from apps.sprints.services.actor import ActorContext
from apps.sprints.services.checks.design_note_service import DesignNoteService
from apps.sprints.services.exceptions import TaskMutationError
from apps.sprints.services.chats.hand_over_events import HandOverEvents
from apps.sprints.services.chats.ticket_uploads import TicketUploads

logger = logging.getLogger(__name__)

__all__ = ['TaskMessageService']


class TaskMessageService:
    @transaction.atomic
    def post(
        self,
        *,
        actor: ActorContext,
        task: Task,
        body: str = '',
        upload_ids: Sequence[str] = (),
        design_note_ids: Sequence[str] = (),
        chat: TaskChat | None = None,
    ) -> TaskMessage:
        """Write the developer's message, with the files already uploaded
        for it and the pictures of the design notes it passes on, and start a
        turn when none is running. Refused with the reason when no turn can
        start, and then nothing is written. Said in `chat`, or else the
        ticket's current chat, started for its assignee when it has none."""
        from apps.sprints.services.flow.flow_entry import FlowEntry
        from apps.sprints.services.runs.task_run_service import TaskRunService

        text = (body or '').strip()
        if not text and not upload_ids:
            raise TaskMutationError('Write something or attach a file before sending it.')
        self.require_credit(task.sprint.project, task.assignee_user)
        # On Flow, never to a ticket code may not be written on now, even with its session open.
        FlowEntry.require_buildable(task)
        runs = TaskRunService()
        if runs.live_run_for(task) is None:
            # Refused when the ticket cannot be worked, and nothing is written.
            runs.require_workable(task)
        uploads = TicketUploads.take(
            user=actor.user,
            purpose=UploadPurpose.TASK_MESSAGE,
            owner_id=task.pk,
            upload_ids=upload_ids,
        )
        chat = chat or TaskChats.current_or_started(task)
        message = TaskMessage.objects.create(task=task, chat=chat, author=actor.user, body=text)
        TaskMessageAttachment.objects.bulk_create(
            [
                *self.attachments(message, uploads),
                *DesignNoteService().attachments(task, message, design_note_ids),
            ]
        )
        if runs.live_run_for(task) is None:
            try:
                runs.start(actor=actor, task=task, chat=chat)
            except TaskMutationError:
                # Another message started the session a moment ago: this one
                # reaches it like any other sent while it runs.
                if runs.live_run_for(task) is None:
                    raise
        from apps.sprints.services.tasks.task_stage_router import TaskStageRouter

        # Waiting on QA or a design review, and the teammate has more to do: it is being worked again.
        TaskStageRouter().back_to_work(task)
        transaction.on_commit(lambda: self.announce(message))
        return message

    def hand_over(self, *, task: Task, user, brief: str) -> TaskMessage:
        """Work a teammate's plain chat about the ticket hands on: the brief as the person's message in the ticket's own
        studio chat, and the panel beside the page told to turn to it."""
        message = self.post(actor=ActorContext(user=user), task=task, body=brief)
        HandOverEvents.to_ticket(task, user)
        return message

    @staticmethod
    def attachments(message: TaskMessage, uploads) -> list[TaskMessageAttachment]:
        """The files uploaded for a message, kept with it."""
        return [
            TaskMessageAttachment(
                message=message,
                file=upload.key,
                original_name=upload.name,
                content_type=upload.content_type,
                size=upload.size,
            )
            for upload in uploads
        ]

    @staticmethod
    def require_credit(project, user) -> None:
        """Every reply is billed, so a message nobody can pay a reply to is refused: a ticket's, or a session's."""
        from services.developer.spend import Spend

        if not Spend.on(project, user=user).afford():
            from apps.sprints.services.task_work.credit_refusal import NO_CREDIT

            raise TaskMutationError(f'{NO_CREDIT} Top up to keep chatting.')

    @staticmethod
    def for_chat(chat: TaskChat) -> QuerySet[TaskMessage]:
        return (
            TaskMessage.objects.filter(chat=chat)
            .select_related('author')
            .prefetch_related('attachments')
            .order_by('created_at')
        )

    @staticmethod
    def waiting_for(run: TaskRun) -> QuerySet[TaskMessage]:
        """Not yet read by any turn of the same chat, or the same project session. A message handing on a ticket code
        may not be written on now is held back (`held_for`), and goes once the ticket is back where it may."""
        return (
            TaskMessageService._undelivered(run)
            .exclude(TaskMessageService._held())
            .prefetch_related('attachments')
            .order_by('created_at')
        )

    @staticmethod
    def deliverable_on(subject) -> bool:
        """Whether a ticket or project session has a message no turn has read and none holds back (`_held`): in any of
        its chats, as a turn started for them reads the current one."""
        undelivered = TaskMessage.objects.filter(**runs_of(subject), delivered_at__isnull=True)
        return undelivered.exclude(TaskMessageService._held()).exists()

    @staticmethod
    def held_for(run: TaskRun) -> QuerySet[TaskMessage]:
        """The messages `waiting_for` holds back (`_held`)."""
        return TaskMessageService._undelivered(run).filter(TaskMessageService._held()).select_related('ticket', 'task')

    @classmethod
    def refusal_to_deliver(cls, run: TaskRun) -> str:
        """Why the turn would have nothing to read but briefs held back, or ''."""
        held = cls.held_for(run).first()
        if held is None or cls.waiting_for(run).exists():
            return ''
        from apps.sprints.services.flow.flow_entry import FlowEntry

        held_on = held.ticket or held.task
        if held_on is None:
            return 'The ticket this chat was handed was deleted.'
        return f'{held_on.code}: {FlowEntry.refusal_to_build(held_on)}'

    @staticmethod
    def _undelivered(run: TaskRun) -> QuerySet[TaskMessage]:
        return TaskMessage.objects.filter(**chat_ids_of(run), delivered_at__isnull=True)

    @staticmethod
    def _held() -> Q:
        """On Flow: a brief whose ticket may not be worked now or was deleted, and a message in a ticket's own chat
        while that ticket may not be worked."""
        from apps.sprints.services.flow.flow_entry import FlowEntry
        from apps.sprints.services.flow.flow_mode import FlowMode

        orphaned = Q(ticket__isnull=True) & FlowMode.projects('session__project__')
        brief = Q(brief=True) & (orphaned | FlowEntry.unworkable('ticket__'))
        return brief | FlowEntry.unworkable('task__')

    def deliver(self, message_id: str, run: TaskRun) -> None:
        """Record that the message reached this turn's session. Once only."""
        updated = TaskMessage.objects.filter(pk=message_id, delivered_at__isnull=True).update(
            run=run,
            delivered_at=timezone.now(),
        )
        if updated:
            self.announce(TaskMessage.objects.select_related('author', 'task__sprint', 'session').get(pk=message_id))

    @staticmethod
    def announce(message: TaskMessage) -> None:
        """Best-effort: the row is the record."""
        from apps.realtime_v2 import RealtimeBus

        from apps.sprints.serializers import TaskMessageSerializer

        try:
            RealtimeBus.task_work.publish_to_owner(
                project_id_of(message),
                ChatPrivacy.owner_of(message),
                'message',
                **live_ids(message),
                message=TaskMessageSerializer(message).data,
            )
        except Exception:
            logger.warning('messages: could not announce %s', message.pk, exc_info=True)
