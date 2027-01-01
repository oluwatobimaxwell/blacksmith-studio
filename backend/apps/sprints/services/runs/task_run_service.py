"""`TaskRunService` — the turns of a ticket's chat, and its pull request.

Starts, queues, stops and records runs. What a run *does* is its step's
(`task_work.steps`). This is the single writer of the row, so the
invariants about a run's state are kept in one place.

Split from `TaskService` because the two have different shapes: that
one is a facade over short transactional mutations; a run spends
minutes outside any transaction, with an agent in the middle of it.
"""

from __future__ import annotations

import logging
from typing import Any

from django.db import IntegrityError, transaction
from django.utils import timezone

from apps.ai.agent_slugs import AgentSlug
from apps.sprints.models import (
    CLOSED_STATUSES,
    FINAL_RUN_STATES,
    LIVE_RUN_STATES,
    ProjectSession,
    RunPhase,
    SprintEventAction,
    Task,
    TaskChat,
    TaskRun,
    TaskRunState,
    TaskStatus,
)
from apps.sprints.services.actor import ActorContext
from apps.sprints.services.audit import record_event
from apps.sprints.services.exceptions import TaskMutationError
from apps.sprints.flow.services import FlowEntry
from apps.sprints.utils.enums import TaskRunKind
from apps.sprints.utils.subject_ids import live_ids, project_id_of, runs_of

logger = logging.getLogger(__name__)

BUSY = 'This ticket already has a run going. Wait for it to finish before starting another.'
COULD_NOT_START = 'This turn could not start because of an error on our side. Send your message again to try once more.'

__all__ = ['TaskRunService']


class TaskRunService:
    # ── starting one ───────────────────────────────────────────────

    @transaction.atomic
    def start(self, *, actor: ActorContext, task: Task, chat: TaskChat | None = None) -> TaskRun:
        """Queue a turn, which reads the developer's waiting messages.

        Refuses rather than queues when the ticket cannot be worked: a
        run that will fail in the worker fails two minutes later, in a
        log, instead of here where somebody is looking at it.
        """
        self.require_workable(task)
        slug = task.assignee_agent_slug.strip()
        run = self.queue(task, TaskRunKind.TURN, agent_slug=slug, chat=chat)
        record_event(
            sprint=task.sprint,
            task=task,
            action=SprintEventAction.TASK_RUN_STARTED,
            actor=actor,
            payload={'run_id': str(run.pk), 'agent_slug': slug},
        )
        return run

    @staticmethod
    def require_workable(task: Task) -> None:
        """Raises with the reason the teammate cannot work this ticket."""
        from apps.github.models import PullRequest, PullRequestStatus

        project = task.sprint.project
        if not project.allows_ai_teammates:
            raise TaskMutationError(
                'AI teammates are switched off for this project. Turn them on in the project settings first.',
            )
        slug = (task.assignee_agent_slug or '').strip()
        if slug not in AgentSlug.values:
            raise TaskMutationError(
                'Put a teammate on this ticket before starting a run.',
            )
        if not project.repo_full_name:
            raise TaskMutationError(
                'This project has no repository yet, so there is nowhere for the work to go.',
            )
        if task.assignee_user_id is None:
            # Refused here rather than after the work is written and paid
            # for: the pull request is opened in the owner's name.
            raise TaskMutationError(
                'Give this ticket an owner before starting a run. The pull request is opened in their name.',
            )
        if task.status == TaskStatus.CANCELLED:
            raise TaskMutationError('This ticket is cancelled. Reopen it first.')
        FlowEntry.require_buildable(task)
        if PullRequest.objects.filter(task=task, status=PullRequestStatus.MERGED).exists():
            raise TaskMutationError("This ticket's pull request is merged. Start a new ticket for more work on it.")

    def queue(
        self,
        subject: 'Task | ProjectSession',
        kind: TaskRunKind,
        *,
        agent_slug: str,
        continues: TaskRun | None = None,
        chat: TaskChat | None = None,
        flow: dict | None = None,
    ) -> TaskRun:
        """Queue one run for a ticket or a project session. One at a time
        per subject, whatever the kind. `continues` is the run this carries
        on from, after its worker died, and what Flow asked of it with it. A
        ticket's run is a turn of `chat`, or else of its current chat. `flow`:
        what Flow asked of the turn (`TaskRun.flow`)."""
        if self.live_run_for(subject) is not None:
            raise TaskMutationError(BUSY)
        try:
            # A savepoint, so losing the race leaves the caller's transaction usable.
            with transaction.atomic():
                run = TaskRun.objects.create(
                    **runs_of(subject),
                    chat=chat or self._chat_of(subject),
                    kind=kind,
                    agent_slug=agent_slug,
                    continues=continues,
                    flow=flow if flow is not None else (continues.flow if continues is not None else {}),
                )
        except IntegrityError as exc:
            raise TaskMutationError(BUSY) from exc
        # After commit, or the worker can read a row its own
        # transaction cannot see yet.
        transaction.on_commit(lambda: self.dispatch(run))
        transaction.on_commit(lambda: self.announce(run))
        return run

    @staticmethod
    def _chat_of(subject: 'Task | ProjectSession') -> TaskChat | None:
        """The chat a ticket's run is a turn of: its current one. A project session's has none."""
        from apps.sprints.services.chats.task_chats import TaskChats

        return TaskChats.current_or_started(subject) if isinstance(subject, Task) else None

    @staticmethod
    def dispatch(run: TaskRun) -> None:
        """Queue the work. Imported here because `apps.ai` imports back into this app."""
        from apps.ai.tasks.implement_task import run_task_implementation

        run_task_implementation.delay(run_id=str(run.pk))
        logger.info('runs: queued %s run %s', run.kind, run.pk)

    # ── stopping one ───────────────────────────────────────────────

    @transaction.atomic
    def interrupt(self, *, task: 'Task | ProjectSession') -> TaskRun:
        """Stop the reply the chat session is giving, and keep the session
        open for the next message, like Esc in the CLI. On a ticket or a project session."""
        run = self.live_run_for(task)
        if run is None or not self.in_session(run):
            raise TaskMutationError('Nothing is replying right now.')
        from apps.sprints.services.task_work.run_signals import RunSignals

        RunSignals(run.pk).interrupt()
        return run

    def try_again(self, *, task: 'Task | ProjectSession') -> TaskRun:
        """Ask again now for a machine for the run waiting for one, rather
        than at its next scheduled try. On a ticket or a project session."""
        from apps.sprints.services.task_work.run_waker import RunWaker

        run = self.live_run_for(task)
        woken = RunWaker().wake(run) if run is not None and run.state == TaskRunState.QUEUED else None
        if woken is None:
            raise TaskMutationError('Nothing in this chat is waiting for a machine.')
        return woken

    def stop(self, *, actor: ActorContext | None, task: 'Task | ProjectSession') -> TaskRun:
        """End the session on a ticket, or a project session's.

        A chat session under way is asked to end: its reply is stopped, what
        it changed is pushed, and its sandbox freed, by the worker holding it,
        within a few seconds. Anything else (still waiting for a machine, or
        setting its sandbox up) has nothing to save, and is taken away with
        its container: the worker then settles a row that is already
        `cancelled` and must stay that way.
        """
        run = self.live_run_for(task)
        if run is None:
            raise TaskMutationError('Nothing is running right now.')
        if self.in_session(run):
            from apps.sprints.services.task_work.session_ending import SessionEnding

            SessionEnding(self).ask(run)
            return run
        self.cancel(run, actor=actor)
        if isinstance(task, Task):
            transaction.on_commit(lambda: self.tear_down(task))
        return run

    def cancel(
        self,
        run: TaskRun,
        *,
        actor: ActorContext | None = None,
        message: str = 'Stopped before it finished.',
        stop_reason: str = '',
    ) -> None:
        """A run taken away from outside its worker: one with nothing to save yet, or a session that lost its worker
        while it ended. A ticket's history records that it finished."""
        self.mark(run, TaskRunState.CANCELLED, message=message, **({'stop_reason': stop_reason} if stop_reason else {}))
        if run.task_id:
            from apps.sprints.services.task_work.step_context import StepContext

            record_event(
                sprint=run.task.sprint,
                task=run.task,
                action=SprintEventAction.TASK_RUN_FINISHED,
                actor=actor or StepContext.actor(run),
                payload={'run_id': str(run.pk), 'state': run.state},
            )

    def rebuild(self, *, actor: ActorContext | None, task: 'Task | ProjectSession') -> str:
        """Throw the ticket's sandbox away and start a fresh one, which the next message runs on, with the developer's
        GitHub access as it is then and the conversation carried on.

        A session under way is ended the way `stop` ends one, so what it changed is pushed first, and the fresh
        sandbox starts once it has: `ending`. A run still waiting or setting up is taken away, and with no run going
        there is nothing to wait for: the fresh sandbox starts now, `starting`.
        """
        run = self.live_run_for(task)
        if run is not None and self.in_session(run):
            from apps.sprints.services.task_work.session_ending import SessionEnding

            SessionEnding(self).ask(run, rebuild=True)
            return 'ending'
        if run is not None:
            self.cancel(run, actor=actor)
        transaction.on_commit(lambda: self.rebuild_sandbox(task))
        return 'starting'

    @staticmethod
    def rebuild_sandbox(subject: 'Task | ProjectSession') -> None:
        """Queue the old sandbox's removal and the fresh one's start, in that order, on the queue that holds the
        Docker API. For a ticket, or a project session."""
        from apps.sandboxes.tasks import rebuild_task_sandbox

        rebuild_task_sandbox.delay(**{f'{field}_id': str(each.pk) for field, each in runs_of(subject).items()})
        logger.info('runs: queued a sandbox rebuild for %s', subject.pk)

    @staticmethod
    def tear_down(subject: 'Task | ProjectSession') -> None:
        """Queue the container's removal, for a ticket or a project
        session, on the queue that holds the Docker API."""
        from apps.sandboxes.tasks import discard_task_sandboxes

        discard_task_sandboxes.delay(**{f'{field}_id': str(each.pk) for field, each in runs_of(subject).items()})
        logger.info('runs: queued tear-down for %s', subject.pk)

    @staticmethod
    def in_session(run: TaskRun) -> bool:
        """A chat session that has its sandbox and is talking or waiting."""
        return (
            run.kind == TaskRunKind.TURN
            and run.state == TaskRunState.RUNNING
            and run.phase in (RunPhase.WRITING, RunPhase.LANDING, RunPhase.READY)
        )

    # ── reading ────────────────────────────────────────────────────

    @classmethod
    def live_run_for(cls, subject: 'Task | ProjectSession') -> TaskRun | None:
        return TaskRun.objects.filter(**runs_of(subject), state__in=LIVE_RUN_STATES).first()

    @staticmethod
    def latest_for(task: Task) -> TaskRun | None:
        return TaskRun.objects.filter(task=task).first()

    @staticmethod
    def load(run_id: str) -> TaskRun | None:
        return (
            TaskRun.objects.select_related(
                'task', 'task__sprint', 'task__sprint__project', 'session', 'session__project'
            )
            .filter(pk=run_id)
            .first()
        )

    # ── running one ────────────────────────────────────────────────

    def execute(self, run: TaskRun) -> dict[str, Any]:
        """Run it. Called from the worker, outside any transaction. A run
        still queued afterwards never got a machine, and the worker asks
        again.
        """
        from apps.sprints.services.task_work.run_heartbeat import RunHeartbeat
        from apps.sprints.services.task_work.steps import TurnStep

        refusal = self.refusal_to_run(run)
        if refusal:
            logger.info('runs: not running %s: %s', run.pk, refusal)
            return {'ok': False, 'state': run.state, 'busy': False}

        # A pull request or test cases are skills in the session now; a run of
        # either kind left from before runs no more.
        if run.kind != TaskRunKind.TURN:
            self.mark(run, TaskRunState.CANCELLED, message='This kind of run is no longer used.')
            return {'ok': False, 'state': run.state, 'busy': False}
        step = TurnStep(self)
        with RunHeartbeat(run.pk).kept():
            try:
                step.execute(run)
            except Exception:
                # Left running, the dead-run sweep would take it for a lost
                # worker and run it again, paying for it twice.
                logger.exception('runs: %s run %s failed', run.kind, run.pk)
                run.refresh_from_db(fields=['state'])
                if run.is_live:
                    self.mark(run, TaskRunState.FAILED, message='This turn stopped on an error on our side.')

        if not run.is_live:
            self._answer_waiting_messages(run)
        return {
            'ok': run.state == TaskRunState.SUCCEEDED,
            'state': run.state,
            'busy': run.state == TaskRunState.QUEUED,
        }

    def _answer_waiting_messages(self, run: TaskRun) -> None:
        """Messages nothing read: sent while a pull request or test cases
        were written, which do not read the chat, or as a session ended. A
        session starts for them, unless something else already has the
        ticket. Not for messages held back (a brief of a ticket that may not be worked now): they stay in the chat
        until they may go. Never raises."""
        from apps.sprints.services.actor import ActorContext
        from apps.sprints.services.chats.task_message_service import TaskMessageService

        subject = run.task or run.session
        if self.live_run_for(subject) is not None:
            return
        if not TaskMessageService.deliverable_on(subject):
            return
        try:
            if run.task_id:
                self.start(actor=ActorContext(user=subject.assignee_user), task=subject)
            else:
                from apps.sprints.flow.lifecycle.work.stage_conversation import StageConversation

                StageConversation.queue_turn(subject, self, run.agent_slug)
        except Exception:
            logger.warning('runs: could not start a session for the messages left on %s', subject.pk, exc_info=True)

    def refusal_to_run(self, run: TaskRun) -> str:
        """Why a worker holding this run's task must not run it, or ''.

        A task's message can reach a worker more than once: a worker that
        dies leaves it unacknowledged, and the broker hands it out again an
        hour later, when the ticket has long moved on. So a run is run only
        while it is waiting to start and is still the ticket's work.
        """
        if run.state != TaskRunState.QUEUED:
            return f'it is {run.state}, not waiting to start'
        if run.task_id and self._closed_since_queued(run):
            self.mark(run, TaskRunState.CANCELLED, message='The ticket was closed before this started.')
            return 'the ticket is closed'
        refusal = self._refusal_to_code(run)
        if refusal:
            self.mark(run, TaskRunState.CANCELLED, message=refusal)
            return 'the ticket left Build'
        live = self.live_run_for(run.task or run.session)
        if live is not None and live.pk != run.pk:
            return f"run {live.pk} is the ticket's work now"
        return ''

    @staticmethod
    def _refusal_to_code(run: TaskRun) -> str:
        """On Flow: the ticket the run works went back before Build while the run waited, or all a chat has to read is
        held back (a brief of a ticket that may not be worked now, or was deleted)."""
        if run.task_id:
            return FlowEntry.refusal_to_build(run.task)
        if run.session_id:
            # Lazy: the chat services load this one.
            from apps.sprints.services.chats.task_message_service import TaskMessageService

            return TaskMessageService.refusal_to_deliver(run)
        return ''

    @staticmethod
    def _closed_since_queued(run: TaskRun) -> bool:
        """The ticket closed while this run waited. A run asked for on a ticket
        already closed is somebody's choice and goes ahead."""
        task = run.task
        if task.status not in CLOSED_STATUSES:
            return False
        return task.completed_at is None or task.completed_at >= run.created_at

    def give_up(self, run: TaskRun, message: str) -> None:
        """Stop waiting for a machine, and say so."""
        self.mark(run, TaskRunState.FAILED, message=message)

    def fail_to_start(self, run_id: str) -> None:
        """A run whose start raised before its turn was under way: ended, saying so, rather than left waiting to start
        with nothing trying it. Read bare, as whatever loading it whole raised may raise again."""
        run = TaskRun.objects.filter(pk=run_id, state=TaskRunState.QUEUED).first()
        if run is not None:
            self.mark(run, TaskRunState.FAILED, message=COULD_NOT_START)

    # ── writing the row ────────────────────────────────────────────

    def mark(self, run: TaskRun, state: str, **fields: Any) -> None:
        """The single writer of a run.

        A stopped run stays stopped: the worker settles a moment after
        its container was taken, with whatever it made of a dead
        stream, and that must not turn "somebody stopped this" into
        "this failed". The worker's copy is from when it started, so the state
        is read afresh and only the fields this call changes are written.
        Every write is announced once it commits.
        """
        with transaction.atomic():
            # Locked, so a Stop and a worker settling at the same moment
            # cannot each read the other's state and write over it.
            held = (
                TaskRun.objects.select_for_update().filter(pk=run.pk).values_list('state', flat=True).first()
                or run.state
            )
            if held in FINAL_RUN_STATES and state != held:
                run.state = held
                logger.info('runs: run %s is %s; not marking it %s', run.pk, held, state)
                return
            self._write(run, state, held, **fields)

    def _write(self, run: TaskRun, state: str, held: str, **fields: Any) -> None:
        changed = {'state', 'updated_at', *fields}
        replied = fields.get('phase') == RunPhase.READY and run.phase != RunPhase.READY
        run.state = state
        for key, value in fields.items():
            setattr(run, key, value)
        if state == TaskRunState.RUNNING and run.started_at is None:
            run.started_at = timezone.now()
            changed.add('started_at')
        from apps.sprints.services.task_work.run_trail_archive import RunTrailArchive

        ended = state not in LIVE_RUN_STATES
        if ended:
            run.ended_at = timezone.now()
            # A run that has stopped has no phase.
            run.phase = ''
            changed |= {'ended_at', 'phase'}
        run.save(update_fields=sorted(changed))
        if ended:
            # Its steps move from Redis, which forgets them, into the database.
            RunTrailArchive().keep(run)
        moved = state != held
        transaction.on_commit(lambda: self.announce(run, ticket=moved))
        if moved:
            transaction.on_commit(lambda: self._tell_chat(run, ended=ended))
        if moved and ended:
            transaction.on_commit(lambda: self._tell_flow(run))
        elif replied:
            transaction.on_commit(lambda: self._tell_flow_replied(run))

    @staticmethod
    def _tell_flow(run: TaskRun) -> None:
        """A turn ended: a Flow stage action waiting on its chat finishes with it (`FlowAgentRuns`)."""
        from apps.sprints.flow.lifecycle.actions.flow_agent_runs import FlowAgentRuns

        FlowAgentRuns().ended(run)

    @staticmethod
    def _tell_flow_replied(run: TaskRun) -> None:
        """A chat's reply ended, its session staying open for the next message: a Flow stage action done once its
        agent has replied finishes now (`FlowAgentRuns`)."""
        from apps.sprints.flow.lifecycle.actions.flow_agent_runs import FlowAgentRuns

        FlowAgentRuns().replied(run)

    @staticmethod
    def _tell_chat(run: TaskRun, *, ended: bool) -> None:
        """A chat's reply moved on: whoever waits on it hears (`StudioNotices`)."""
        from apps.sprints.services.chats.studio_notices import StudioNotices

        StudioNotices().moved(run, ended=ended)

    def announce(self, run: TaskRun, *, ticket: bool = True) -> None:
        """Tell the project where this run has got to. Best-effort: the
        row is the record.

        `ticket` false for a move within a state (a new phase), which leaves
        the ticket and its lists as they were."""
        from apps.realtime_v2 import RealtimeBus
        from apps.sprints.serializers import TaskRunSerializer
        from apps.sprints.services.chats.chat_privacy import ChatPrivacy
        from apps.sprints.services.chats.task_chats import TaskChats
        from apps.sprints.services.live import ActiveRuns, TaskLive

        project_id = project_id_of(run)
        try:
            # Whole to its chat's owner; its public form, the chat taken out, to everyone else on the project.
            data = TaskRunSerializer(run).data
            owner_id = ChatPrivacy.owner_of(run)
            RealtimeBus.task_work.publish_to_owner(project_id, owner_id, 'moved', **live_ids(run), run=data)
            RealtimeBus.task_work.publish_to_others(
                project_id, owner_id, 'moved', **live_ids(run), run=ChatPrivacy.public_run(data)
            )
        except Exception:
            logger.warning('runs: could not announce run %s', run.pk, exc_info=True)
        # A run saves what it did to the ticket (a branch, a pull request)
        # before it settles, and whether anyone is working changes.
        if ticket and run.task_id:
            TaskLive().publish(run.task_id)
            TaskChats.announce(run.task)
        ActiveRuns().publish(project_id)
