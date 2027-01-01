"""`ProjectSessionService` — a person's chats with a teammate on a project, not tied to a ticket: about deploying it, or
its code."""

from __future__ import annotations

from typing import Sequence

from django.db import transaction
from django.utils import timezone
from django.db.models import OuterRef, QuerySet, Subquery
from django.db.models.functions import JSONObject

from apps.uploads.enums import UploadPurpose

from apps.sprints.flow.lifecycle.work.stage_conversation import StageConversation
from apps.sprints.models import ProjectSession, Task, TaskMessage, TaskMessageAttachment, TaskRun
from apps.sprints.utils.enums import ProjectSessionKind, TaskRunKind
from apps.sprints.services.checks.design_note_service import DesignNoteService
from apps.sprints.services.exceptions import TaskMutationError
from apps.sprints.services.chats.hand_over_events import HandOverEvents
from apps.sprints.services.chats.session_list_events import SessionListEvents
from apps.ai.utils.chat_title import chat_title

from apps.sprints.services.chats.origin_chat import OriginChat
from apps.sprints.services.chats.session_draft import SessionDraft
from apps.sprints.services.chats.session_kinds import SessionKinds
from apps.sprints.services.chats.studio_notices import StudioNotices
from apps.sprints.services.chats.task_message_service import TaskMessageService
from apps.sprints.services.runs.stage_turn import StageTurn
from apps.sprints.services.runs.task_run_service import TaskRunService
from apps.sprints.services.chats.ticket_uploads import TicketUploads

__all__ = ['ProjectSessionService']


class ProjectSessionService:
    def __init__(self, runs: TaskRunService | None = None) -> None:
        self._runs = runs or TaskRunService()

    @staticmethod
    def history(project, user, kind: str) -> QuerySet[ProjectSession]:
        """Their chats of this kind on the project, the latest active first, each with what its latest run says of where
        the session stands; deleted ones, and those asked from inside an artifact, left out."""
        latest_run = (
            TaskRun.objects.filter(session=OuterRef('pk'))
            .order_by('-created_at')
            .values(run=JSONObject(state='state', phase='phase', kind='kind', end_asked_at='end_asked_at'))[:1]
        )
        return (
            ProjectSession.objects.filter(
                project=project,
                user=user,
                kind=kind,
                deleted_at__isnull=True,
                hidden=False,
            )
            .select_related('origin_conversation')
            .prefetch_related('apps')
            .annotate(latest_run=Subquery(latest_run))
            .order_by('-updated_at')
        )

    @staticmethod
    def of_person(project, user) -> QuerySet[ProjectSession]:
        """Every chat of theirs on the project, of every kind and with every teammate, the latest active first; deleted
        ones, and those asked from inside an artifact, left out."""
        return (
            ProjectSession.objects.filter(project=project, user=user, deleted_at__isnull=True, hidden=False)
            .select_related('origin_conversation')
            .prefetch_related('apps')
            .order_by('-updated_at')
        )

    @staticmethod
    def latest_on_ticket(user, kind: str) -> Subquery:
        """For annotating tickets: the id of the person's latest chat of this kind that worked each, else null."""
        return Subquery(
            ProjectSession.objects.filter(
                user=user, kind=kind, deleted_at__isnull=True, tickets__task_id=OuterRef('pk')
            )
            .order_by('-updated_at')
            .values('id')[:1],
        )

    @classmethod
    def worked_on(cls, project, user, kind: str, task_id) -> QuerySet[ProjectSession]:
        """Their chats of this kind on the project that worked the ticket, the latest active first."""
        return cls.history(project, user, kind).filter(tickets__task_id=task_id)

    @classmethod
    def with_teammate(cls, project, user, agent_slug: str, kind: str = '') -> QuerySet[ProjectSession]:
        """Their chats with this teammate on the project, of `kind` or every kind, the latest active first."""
        sessions = cls.of_person(project, user).filter(agent_slug=agent_slug)
        return sessions.filter(kind=kind) if kind else sessions

    def start(
        self,
        project,
        user,
        kind: str,
        origin_id=None,
        draft: SessionDraft | None = None,
        *,
        end_others: bool = True,
    ) -> ProjectSession:
        """A new, empty chat, remembering the plain chat it was started from when `origin_id` names one of the
        person's on the project; refused when it is not. Their other chats' open sessions end, so a sandbox is not kept
        for a chat they left. With a `draft`, what the studio's new chat held before its first message: the chat is
        made with its id, base branch and apps, all or nothing; their chat of that id when it is made already, so a
        retry makes no second one; refused when the id is anyone else's."""
        draft = draft or SessionDraft()
        if draft.id and (made := ProjectSession.objects.filter(pk=draft.id).first()):
            return self._made_already(made, project, user, kind)
        from apps.studio_apps.builds.app_builds import AppBuilds

        origin = OriginChat.of(project, user, origin_id) if origin_id else None
        with transaction.atomic():
            session = self._create(project, user, kind, origin, draft)
            for app_id in draft.app_ids:
                AppBuilds().add(session, user, app_id)
        if end_others:
            for each in self.history(project, user, kind).exclude(pk=session.pk):
                self._end(each)
        return session

    @staticmethod
    def _made_already(made: ProjectSession, project, user, kind: str) -> ProjectSession:
        if made.user_id != user.pk or made.project_id != project.pk or made.kind != kind or made.deleted_at:
            raise TaskMutationError('This chat could not be started. Start a new one.')
        return made

    def start_with(self, project, user, agent_slug: str, kind: str = '', *, unattended: bool = False) -> ProjectSession:
        """A new, empty chat with a teammate: of `kind`, or else the agent's, theirs where its kind lets it change hands. Nothing is started, nor any other chat's session ended, for a teammate the project does not have. `unattended`, a chat Flow starts: the person's other chats keep running."""
        if agent_slug:
            self._require_teammate(agent_slug)
        session = self.start(project, user, kind or ProjectSessionKind.AGENT, end_others=not unattended)
        if agent_slug and session.agent_slug != agent_slug and SessionKinds.of(session.kind).can_change_teammate:
            self.change_teammate(session, agent_slug)
        return session

    @staticmethod
    def set_base(session: ProjectSession, base_branch: str) -> ProjectSession:
        """The branch the chat's own is cut from and its pull request goes into; '' for the repository's default.
        Chosen before its first push: after it, the branch already stands on its base."""
        if session.branch or session.github_pr_number:
            raise TaskMutationError('This chat has pushed its work already, so its base branch is set.')
        session.base_branch = base_branch.strip()
        session.save(update_fields=['base_branch', 'updated_at'])
        return session

    def change_teammate(self, session: ProjectSession, agent_slug: str) -> ProjectSession:
        """Give a code chat to another of the project's teammates. The open session ends, so the next message starts
        with them, told the chat so far."""
        if not SessionKinds.of(session.kind).can_change_teammate:
            raise TaskMutationError('This chat keeps its teammate.')
        self._require_teammate(agent_slug)
        if agent_slug != session.agent_slug:
            self._end(session)
            session.agent_slug = agent_slug
            session.save(update_fields=['agent_slug', 'updated_at'])
        return session

    @staticmethod
    def _require_teammate(agent_slug: str) -> None:
        from apps.ai.agent_registry import agent_registry

        if agent_slug not in agent_registry.teammates:
            raise TaskMutationError(f'No such teammate: {agent_slug!r}.')

    @staticmethod
    def _create(project, user, kind: str, origin=None, draft: SessionDraft | None = None) -> ProjectSession:
        draft = draft or SessionDraft()
        made = {'pk': draft.id} if draft.id else {}
        session = ProjectSession.objects.create(
            project=project,
            user=user,
            kind=kind,
            agent_slug=SessionKinds.of(kind).teammate,
            origin_conversation=origin,
            base_branch=draft.base_branch.strip(),
            **made,
        )
        SessionListEvents.changed(session)
        return session

    def delete(self, session: ProjectSession) -> None:
        """Out of the history, with its session ended, its sandbox taken away and the key its apps' `dev` ran with
        revoked; its runs are kept for their usage."""
        from apps.sandboxes.tasks import discard_task_sandboxes
        from apps.studio_apps.services.app_dev_installs import AppDevInstalls

        self._end(session)
        AppDevInstalls.chat_deleted(session)
        session.deleted_at = timezone.now()
        session.save(update_fields=['deleted_at', 'updated_at'])
        SessionListEvents.changed(session)
        transaction.on_commit(lambda: discard_task_sandboxes.delay(session_id=str(session.pk)))

    def _end(self, session: ProjectSession) -> None:
        if self._runs.live_run_for(session) is not None:
            self._runs.stop(actor=None, task=session)

    @transaction.atomic
    def send(
        self,
        session: ProjectSession,
        *,
        author,
        body: str = '',
        upload_ids: Sequence[str] = (),
        design_note_ids: Sequence[str] = (),
        view: dict | None = None,
        ticket: Task | None = None,
        hands_over: bool = True,
        agent_slug: str = '',
        flow: dict | None = None,
        turn: dict | None = None,
    ) -> TaskMessage:
        """Their message, with the files already uploaded for it (for the chat, or for `ticket`, the ticket it hands
        on, which it keeps) and the pictures of the design notes it passes on, read by the turn running now, or
        starting one. `hands_over`: the message hands `ticket` on to be worked (a brief, held back on Flow while no
        code may be written on it); off, it is only about the ticket. `agent_slug`: the agent the turn it starts is
        taken by, when not the chat's own: Flow's planning agent drafting in the ticket's chat. `flow`: what Flow asked
        that agent, when Flow sent it (`TaskMessage.flow`). `turn`: what Flow asked of the turn the message starts when it is
        no Flow message of its own (a ticket's brief Flow handed over); else taken from `flow` (`TaskRun.flow`)."""
        text = (body or '').strip()
        if not text and not upload_ids:
            raise TaskMutationError('Write something or attach a file before sending it.')
        self.require_sendable(session.project, session.user)
        uploads = TicketUploads.take(
            user=author,
            purpose=UploadPurpose.TASK_MESSAGE,
            owner_id=str(ticket.pk) if ticket else session.pk,
            upload_ids=upload_ids,
        )
        message = TaskMessage.objects.create(
            session=session,
            author=author,
            body=text,
            view=view or {},
            ticket=ticket,
            brief=ticket is not None and hands_over,
            flow=flow or {},
        )
        if not session.title:
            session.title = chat_title(text)
        session.save(update_fields=['title', 'updated_at'])
        SessionListEvents.changed(session)
        TaskMessageAttachment.objects.bulk_create(
            [
                *TaskMessageService.attachments(message, uploads),
                *DesignNoteService().attachments(session, message, design_note_ids),
            ]
        )
        transaction.on_commit(lambda: TaskMessageService.announce(message))
        StudioNotices.seen(session)
        asked = turn if turn is not None else StageTurn.record(flow, ticket)
        live = self._runs.live_run_for(session)
        if live is None:
            if agent_slug or asked:
                self._runs.queue(session, TaskRunKind.TURN, agent_slug=agent_slug or session.agent_slug, flow=asked)
            else:
                # A person's own message: for a Flow stage's agent when one waits on them in this chat.
                StageConversation.queue_turn(session, self._runs, session.agent_slug)
        elif asked:
            # The open session reads it: what Flow asks of the turn is this now (`TicketChats.make_room`).
            TaskRun.objects.filter(pk=live.pk).update(flow=asked)
        return message

    def hand_over(
        self,
        project,
        user,
        agent_slug: str,
        brief: str,
        kind: str = '',
        upload_ids: Sequence[str] = (),
        ticket: Task | None = None,
        unattended: bool = False,
    ) -> ProjectSession:
        """Work handed on to a teammate: a new chat of `kind`, or else the agent's, theirs where its kind lets it change
        hands, with the brief as the person's first message, and the panel beside the page told to turn to
        it. Checked before the person's other chats of the kind end. `unattended`, for work started without the
        person (Flow's automatic pull): their other chats keep running and their panel stays where it is."""
        self.require_sendable(project, user)
        with transaction.atomic():
            session = self.start_with(project, user, agent_slug, kind, unattended=unattended)
            turn = StageTurn.teammate(ticket, agent_slug) if unattended and ticket is not None else None
            self.send(session, author=user, body=brief, upload_ids=upload_ids, ticket=ticket, turn=turn)
            if not unattended:
                HandOverEvents.to_session(session)
        return session

    @staticmethod
    def require_sendable(project, user) -> None:
        """A message is refused with no repository for the work to go to, or no credit to pay its reply."""
        if not project.repo_full_name:
            raise TaskMutationError('This project has no repository yet, so there is nowhere for the work to go.')
        TaskMessageService.require_credit(project, user)

    def interrupt(self, session: ProjectSession) -> TaskRun:
        """Stop the reply being given, and keep the session open, like Esc in the CLI."""
        return self._runs.interrupt(task=session)

    def try_again(self, session: ProjectSession) -> TaskRun:
        """Ask again now for a machine for the turn waiting for one."""
        return self._runs.try_again(task=session)

    def rebuild(self, session: ProjectSession) -> str:
        """Swap the session's sandbox for a fresh one: `ending` when a reply under way must push first, else
        `starting`."""
        return self._runs.rebuild(actor=None, task=session)

    def stop(self, session: ProjectSession) -> TaskRun:
        """End the session: a reply under way is asked to end and push what it changed; a turn still waiting for a
        machine is taken away."""
        return self._runs.stop(actor=None, task=session)

    @staticmethod
    def runs(session: ProjectSession) -> QuerySet[TaskRun]:
        return TaskRun.objects.filter(session=session).order_by('created_at')

    @staticmethod
    def messages(session: ProjectSession) -> QuerySet[TaskMessage]:
        return (
            TaskMessage.objects.filter(session=session)
            .select_related('author')
            .prefetch_related('attachments')
            .order_by('created_at')
        )
