"""`TurnStep` — the teammate's Claude Code session in the chat.

Set up once: the sandbox, the ticket's branch, and the developer's first
messages. From then on it answers message after message like the CLI,
pushing what each reply changed, until it has waited an hour with
nothing said or the developer ends it. Messages reach it through its inbox.
The branch is continued when it has been pushed before, so a reply lands on
the pull request that is already open.
"""

from __future__ import annotations

import logging
from typing import TYPE_CHECKING, Any, Iterator

from django.conf import settings

from apps.sprints.models import RunPhase, RunStopReason, TaskRun, TaskRunState
from apps.sprints.utils.subject_ids import subject_of
from apps.sprints.services.task_work.cancel_watch import CancelWatch
from apps.sprints.services.task_work.conflict_fix import ConflictFix
from apps.sprints.services.task_work.credit_refusal import CreditRefusal
from apps.sprints.services.task_work.run_inbox import RunInbox
from apps.sprints.services.task_work.run_signals import RunSignals
from apps.sprints.services.task_work.step_context import StepContext

if TYPE_CHECKING:
    from apps.sprints.services.runs.task_run_service import TaskRunService

__all__ = ['TurnStep']

logger = logging.getLogger(__name__)

#: How many of its last words stand for a run that was cut short.
LAST_SAID = 3
MAX_ACCOUNT_CHARS = 6_000


class TurnStep:
    def __init__(self, runs: 'TaskRunService') -> None:
        self._runs = runs

    @staticmethod
    def _prompt(run: TaskRun, messages: list[str]) -> str:
        """The developer's waiting messages, as written, for a session that
        carries its transcript on. One that has none to carry on is told the
        ticket, or for a project session its DevOps brief, and the chat so far,
        so the conversation still goes on."""
        from services.developer.implement import TurnPrompt

        from apps.sprints.services.chats.chat_review import ChatReview
        from apps.sprints.services.chats.origin_chat import OriginChat
        from apps.sprints.services.task_work.chat_history import ChatHistory
        from apps.sprints.services.task_work.session_prompt import SessionPrompt

        carries_on = TurnStep._carries_on(run)
        history = '' if carries_on else ChatHistory().before(run)
        if not run.task_id:
            review = ChatReview.brief(run)
            if carries_on:
                return TurnPrompt.follow_up(messages) if not review else SessionPrompt.news(messages, review)
            session = run.session
            return SessionPrompt.build(
                kind=session.kind,
                project=session.project,
                messages=messages,
                history=history,
                review=review,
                origin=OriginChat.transcript(session),
            )
        task = run.task
        return TurnPrompt.build(
            title=task.title,
            description=task.description or '',
            code=task.code or '',
            messages=messages,
            first=not carries_on,
            history=history,
        )

    @staticmethod
    def _carries_on(run: TaskRun) -> bool:
        """Whether the session has a transcript kept from before to carry on."""
        from services.developer.sessions import AgentSession
        from services.developer.sessions.transcript_store import TranscriptStore

        session = AgentSession.for_run(run)
        try:
            return session is not None and TranscriptStore().exists(session.id)
        except Exception:
            # Unreadable is as good as missing: the ticket and the chat are said again.
            logger.warning(
                'turn: could not tell whether session %s was kept', session.id if session else '', exc_info=True
            )
            return False

    def execute(self, run: TaskRun) -> None:
        """Write, push, and record how it ended. Every ending goes through
        `_settle`, including a stream that dies without saying how."""
        from apps.ai.services.implementation_thread import ImplementationThread
        from services.developer import ProjectSandboxDev
        from services.developer.progress import RunProgress

        teammate = StepContext.teammate_name(run)
        conversation = StepContext.conversation_of(run)
        self._runs.mark(
            run,
            TaskRunState.RUNNING,
            conversation=conversation,
            phase=RunPhase.PREPARING,
        )

        developer = ProjectSandboxDev(StepContext.project(run), user=StepContext.owner(run), run=run)
        thread = ImplementationThread(conversation)
        # The thread shows one line at a time; the progress keeps every
        # line, for the studio's activity. Two readers of one stream.
        progress = RunProgress.for_run(run)
        inbox = RunInbox(run)
        messages = inbox.take()
        with thread.opened():
            done = thread.follow(
                progress.watching(
                    CancelWatch(run).watching(
                        self._tracked(
                            run,
                            developer.watch_implementation(
                                StepContext.work(run),
                                author=teammate,
                                prompt=self._prompt(run, messages),
                                inbox=inbox,
                                run_id=str(run.pk),
                                pushed_before=StepContext.pushed_before(run),
                                runner=self._runner(
                                    run,
                                    author=teammate,
                                    inbox=inbox,
                                    merge_in=ConflictFix.merge_in(messages, subject_of(run)),
                                    on_progress=lambda line: (
                                        thread.say(line, force=True),
                                        progress.note(line),
                                    ),
                                ),
                            ),
                        )
                    )
                )
            )
            thread.close(self._settle(run, done))
        asked = RunSignals(run.pk).take_rebuild()
        if asked or self._unresponsive(done):
            # Asked to rebuild, or its sandbox stopped answering: the work is pushed and the sandbox let go, so swap it
            # for a fresh one the next message runs on.
            self._runs.rebuild_sandbox(StepContext.subject(run))
        else:
            self._read_machine(run)

    def _tracked(self, run: TaskRun, events: Iterator[dict[str, Any]]) -> Iterator[dict[str, Any]]:
        """The same stream, with each phase and each push written down as it
        passes. Both are consumed here: nothing downstream renders one."""
        from services.developer.progress import StreamEnd

        with StreamEnd.held(events):
            for event in events:
                kind = event.get('kind')
                if kind == 'phase':
                    moved = RunPhase.known(event.get('name') or '')
                    if moved:
                        # Whether the model's provider still refused the reply, read by Flow as the reply ends.
                        self._runs.mark(run, run.state, phase=moved, reply_refused=bool(event.get('refused')))
                    if moved == RunPhase.READY:
                        self._read_machine(run)
                elif kind == 'pushed':
                    self._pushed(run, branch=event.get('branch') or '', commit_sha=event.get('commit_sha') or '')
                else:
                    if kind == 'file_change':
                        self._edited(run)
                    yield event

    @staticmethod
    def _read_machine(run: TaskRun) -> None:
        """After a reply, and once the session ends: its sandbox as the studio shows it, its files and where it
        stands against GitHub."""
        if not settings.AGENT_SANDBOXES_ENABLED:
            return
        from apps.sandboxes.tasks import read_machine

        from apps.sprints.utils.subject_ids import live_of

        read_machine.delay(**live_of(subject_of(run)))

    @staticmethod
    def _edited(run: TaskRun) -> None:
        """An edit landed mid-reply: the studio's files and change follow the teammate as it writes."""
        if settings.AGENT_SANDBOXES_ENABLED:
            from apps.sandboxes.services import MachineReads

            MachineReads().after_edit(subject_of(run))

    def _pushed(self, run: TaskRun, *, branch: str, commit_sha: str) -> None:
        """A reply's push: the ticket gains its branch, and the run the
        commit, so the change shows on the page as the session goes on; the
        push is kept on its own too."""
        from apps.sprints.services.tasks.task_push_service import TaskPushService

        self._keep_branch(run, branch)
        self._runs.mark(run, run.state, branch=branch, commit_sha=commit_sha)
        # Each reply's push on its own, so the studio can show and undo one turn.
        TaskPushService().record(run, branch=branch, commit_sha=commit_sha)

    @staticmethod
    def _keep_branch(run: TaskRun, branch: str) -> None:
        """The branch it pushed to, kept on the ticket or the session it is for, so the next run continues it; a
        session's tickets are given it too."""
        from apps.sprints.services.chats.session_tickets import SessionTickets
        from apps.sprints.services.tasks.task_service import TaskService

        if not branch:
            return
        if not run.task_id:
            if run.session.branch != branch:
                run.session.branch = branch
                run.session.save(update_fields=['branch', 'updated_at'])
            # Every push, not only a new branch: a ticket handed in before this was kept learns it on the next one.
            SessionTickets().carry_branch(session=run.session, actor=StepContext.actor(run))
            return
        if run.task.github_branch != branch:
            TaskService().update_task(actor=StepContext.actor(run), task=run.task, github_branch=branch)

    @classmethod
    def _runner(
        cls,
        run: TaskRun,
        *,
        author: str,
        on_progress: Any = None,
        inbox: Any = None,
        merge_in: str = '',
    ) -> Any:
        """A container of its own when sandboxes are on, and the shared
        sidecar otherwise. Chosen here because `services/developer` must
        not import an app, and a sandbox is a row.

        The teammate carries on the session it keeps on the ticket: what it
        read and why is still in its context, so it does not read it all
        again. Its commits carry the ticket owner's name and email."""
        if not settings.AGENT_SANDBOXES_ENABLED:
            if on_progress is not None and run.session_id and run.session.apps.exists():
                # Only a chat's own sandbox holds an app's folder: on the shared sidecar it is never brought in.
                on_progress("This server runs chats without sandboxes, so this reply can't work on the chat's apps.")
            return None

        from apps.github.services.session_github import SessionGithub
        from apps.sandboxes.services import SandboxRunner
        from apps.users.models import StudioSettings
        from services.developer.sessions import AgentSession
        from services.developer.spend import Spend

        from apps.studio_apps.builds.app_chat_work import AppChatWork

        project, owner = StepContext.project(run), StepContext.owner(run)
        name, email = StepContext.identity_of(owner, fallback=author)
        return SandboxRunner(
            session=AgentSession.for_run(run),
            merge_in=merge_in,
            # A hidden chat has nobody to answer a question or approve a plan: each ask is one reply, which ends.
            persistent=not (run.session_id and run.session.hidden),
            subject=StepContext.subject(run),
            # The developer's session: its commits are theirs, and `gh` acts as them on the project's repository.
            author=name,
            email=email,
            github=SessionGithub().for_project(project),
            # How the owner wants the teammate to work with them in this workspace, set as the session opens.
            working_style=StudioSettings.for_member(owner, project.organization).working_style,
            # A turn Flow started: nobody reads it as it works, so its agent asks nobody and decides itself.
            unattended=bool(run.flow),
            # The Studio apps the chat works on: each a folder beside the repository.
            app_work=AppChatWork.of(run.session, author=name, email=email) if run.session_id else None,
            # Who pays for the agent's tokens. Without it the run is
            # recorded against nobody and billed to nobody.
            spend=Spend.on(project, user=owner, kind=Spend.IMPLEMENT, run=run),
            on_progress=on_progress,
            inbox=inbox,
            actor=owner,
            message=StepContext.commit_message(StepContext.work(run)),
        )

    def _settle(self, run: TaskRun, done: dict[str, Any] | None) -> str:
        """Write down how it ended, and answer with what the thread shows.

        A run somebody stopped already says so; the dead stream that
        follows must not rewrite it as a failure.
        """
        self._keep_account(run, done)
        run.refresh_from_db(fields=['state', 'message'])
        if not run.is_live:
            return run.message

        outcome = (done or {}).get('outcome')
        if outcome is None:
            self._runs.mark(run, TaskRunState.FAILED, message='The run stopped before it finished.')
            return ''
        if outcome.reason == 'busy':
            # Waiting for a machine is not a failure: the worker asks again.
            self._runs.mark(run, TaskRunState.QUEUED, message=outcome.message)
            return outcome.message
        if outcome.reason == 'no_credit':
            return CreditRefusal(self._runs).settle(run)
        written = (done or {}).get('text') or ''
        if self._unresponsive(done):
            self._runs.mark(run, TaskRunState.FAILED, message=outcome.message, stop_reason=RunStopReason.UNRESPONSIVE)
            return outcome.message
        if not outcome.ok:
            state = TaskRunState.NO_CHANGE if outcome.reason == 'no_change' else TaskRunState.FAILED
            # A turn that changed nothing, such as an answer to a question,
            # is said in the agent's own words.
            message = written if state == TaskRunState.NO_CHANGE and written else outcome.message
            self._runs.mark(run, state, message=message[:MAX_ACCOUNT_CHARS])
            return message
        self._landed(run, outcome)
        return written or f'Pushed `{outcome.branch}`.'

    @staticmethod
    def _unresponsive(done: dict[str, Any] | None) -> bool:
        """Whether the session ended because its sandbox stopped answering."""
        from services.developer.implement import ImplementPass

        outcome = (done or {}).get('outcome')
        return outcome is not None and outcome.reason == ImplementPass.UNRESPONSIVE

    @staticmethod
    def _keep_account(run: TaskRun, done: dict[str, Any] | None) -> None:
        """Write down the agent's reply: what the chat shows for the turn.

        Its closing summary when it got that far; otherwise the last things
        it said before the run was cut short, from its steps.
        """
        from apps.sprints.services.task_work.run_trail_archive import RunTrailArchive

        account = str((done or {}).get('text') or '').strip()
        if not account:
            said = RunTrailArchive().said(run, LAST_SAID)
            account = '\n\n'.join(said)
        if account:
            TaskRun.objects.filter(pk=run.pk).update(summary=account[:MAX_ACCOUNT_CHARS])

    def _landed(self, run: TaskRun, outcome: Any) -> None:
        """The ticket gains its branch, and the run the record of the push."""
        self._keep_branch(run, outcome.branch)
        self._runs.mark(
            run,
            TaskRunState.SUCCEEDED,
            branch=outcome.branch,
            commit_sha=outcome.commit_sha,
        )
