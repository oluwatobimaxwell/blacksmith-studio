"""`SandboxRunner` — the agent, in a container of its own.

The `AgentRunner` an implementation run gets once sandboxes are in
play. Everything about the container is here; `Implementer` sees one
method that yields steps and hands back what was pushed.

It lives in this app rather than beside `Implementer` for one reason:
it needs `SandboxService`, and `services/developer` owns no models and
must not start. Apps may reach into services; services may not reach
back.

The container works the branch the way an engineer does: it fetches
what is already pushed, carries on from it, commits, and pushes. It
does all of that through the git gate, holding a grant for this one
branch and never a GitHub credential. Nothing is cut or landed on this
side, so no tree here can outlive the run or be removed from under it.
"""

from __future__ import annotations

import logging
from typing import TYPE_CHECKING, Any, Iterator

from services.developer.container import ContainerError
from services.developer.github.repository import GitError
from services.developer.implement import AgentRunner, BranchUnavailable, RunHandoff, SessionUnresponsive
from services.developer.implement.branch_so_far import BranchSoFar
from services.developer.implement.merge_note import MergeNote
from services.developer.implement.landing import COMMIT_EMAIL

from apps.sandboxes.enums import OperationKind
from apps.sandboxes.services.file_edits import FileEdits
from apps.sandboxes.services.git_gate import GitGrants
from apps.sandboxes.services.sandbox_service import SandboxService
from apps.sandboxes.services.work_in_progress import WorkInProgress

if TYPE_CHECKING:
    from services.developer.sessions import AgentSession
    from services.developer.spend import Spend

    from apps.sandboxes.services.subject import Subject

logger = logging.getLogger(__name__)

#: A persistent session's own events, as the run's phase.
REPLY_PHASES = {'working': 'writing', 'ready': 'ready'}

__all__ = ['SandboxRunner']


class SandboxRunner(AgentRunner):
    pushes = True

    def __init__(
        self,
        *,
        subject: 'Subject',
        author: str,
        message: str,
        actor: Any = None,
        spend: 'Spend | None' = None,
        service: SandboxService | None = None,
        grants: GitGrants | None = None,
        on_progress: Any = None,
        inbox: Any = None,
        session: 'AgentSession | None' = None,
        merge_in: str = '',
        persistent: bool = False,
        email: str = COMMIT_EMAIL,
        github: Any = None,
        working_style: str = '',
        unattended: bool = False,
        app_work: Any = None,
    ) -> None:
        """`session` is the one the teammate keeps on the ticket. `merge_in`
        is a base branch to merge into the ticket's branch before the agent
        starts, for a run that brings the branch up to date. `persistent`
        keeps the agent answering the developer's messages, like the CLI,
        and commits and pushes after every reply. `author` and `email` are
        who its commits are by. `github`, when given, is the developer's own
        GitHub access for the session's `gh` command. `working_style` is how they want the teammate to work with
        them, set in the session's configuration. `unattended`, a chat no person reads as it works: its agent asks
        nobody. `app_work`, when the chat works on a Studio app, is its folder
        beside the tree: brought in before the agent starts, worked in with the tree, and saved after each reply and
        at the end."""
        self._subject = subject
        self._author = author
        self._message = message
        #: Whose credential the gate falls back to on a project the App
        #: is not installed on.
        self._actor = actor
        self._spend = spend
        self._service = service or SandboxService()
        self._grants = grants or GitGrants()
        self._on_progress = on_progress
        self._inbox = inbox
        self._session = session
        self._merge_in = merge_in
        self._persistent = persistent
        self._email = email
        self._github = github
        self._working_style = working_style
        self._unattended = unattended
        self._app_work = app_work

    def watch(self, *, prompt: str, target: Any = None) -> Iterator[dict[str, Any]]:
        branch = target.branch
        operation, box = self._service.acquire(
            subject=self._subject,
            kind=OperationKind.IMPLEMENT,
            on_progress=self._on_progress,
        )
        grant = None
        conflicts: list[str] | None = None
        try:
            grant = self._grants.open(sandbox=operation.sandbox, branch=branch, actor=self._actor)
            box.use_remote(grant.url)
            if box.abandon_unfinished_merge():
                logger.info('sandbox run: undid a merge an earlier run left in conflict')
            base = self._base(box, operation.sandbox.base_sha)
            prompt = self._onto_branch(box, branch, prompt, base=base, must_continue=target.must_continue)
            box.work_on(branch)
            prompt = f'{prompt}\n\nYou are on the ticket\'s branch, `{branch}`.'
            if self._base_branch:
                prompt = f'{prompt} It is cut from `{self._base_branch}`: open its pull request against `{self._base_branch}`.'
            # The agent may commit for itself, and its commits are the
            # teammate's like the ones made for it.
            box.sign_as(self._author, self._email)
            if self._app_work is not None:
                prompt = f'{prompt}{self._app_work.ready(box, say=self._say)}'
            # Anything past here is this run's: a merge, the agent's own
            # commits, or what is committed for it below.
            started = box.head_sha()
            conflicts = self._merged(box, branch) if self._merge_in else None
            if conflicts is not None:
                prompt = f'{prompt}\n\n{MergeNote.render(conflicts)}'
            try:
                summary = yield from self._steps(
                    box, prompt, agent_tools_url=grant.agent_tools_url, base=base, branch=branch,
                )
            except BaseException:
                # Cut short: stopped, the stream dropped, the agent failed.
                # Whatever it wrote goes onto the branch first, so the next
                # session starts from it rather than from the last push; but
                # never a merge still holding conflict markers.
                if not self._left_in_conflict(box, conflicts):
                    WorkInProgress.save(box, branch, message=self._message, author=self._author, email=self._email, since=started)
                raise
            if conflicts:
                left = box.unresolved(conflicts)
                if left:
                    raise GitError(f'Conflicts were left unresolved in {", ".join(left)}, so nothing was pushed.')
            head = self._commit(box) or box.head_sha()
            sha = head if head != started else ''
            if not sha:
                logger.info('sandbox run: the agent changed nothing')
                return RunHandoff(summary=summary)
            self._push(box, branch)
            return RunHandoff(pushed_sha=sha, summary=summary)
        finally:
            if self._app_work is not None:
                self._service.save_apps(operation.sandbox, box, saved=self._app_work.save(box, say=self._say))
            if grant is not None:
                self._grants.revoke(grant.grant)
            # Kept rather than discarded: this is an implementation,
            # and the review that follows wants the same container.
            # `release` knows which kinds hand on and which end.
            self._service.release(operation, box=box)

    @property
    def _base_branch(self) -> str:
        """The branch a chat chose to work from; '' for the default branch, which the tree is cloned on, and for a
        ticket, which always works from it."""
        return getattr(self._subject, 'base_branch', '') or ''

    def _base(self, box: Any, cloned_at: str) -> str:
        """What the branch's own commits are counted from: where the tree was cloned, the default branch; or the
        branch the chat chose, as GitHub has it now. Raises when that branch cannot be fetched, rather than counting
        from the wrong place."""
        if not self._base_branch:
            return cloned_at
        if not box.fetch_branch(self._base_branch):
            raise BranchUnavailable(f'{self._base_branch} could not be fetched, so the work could not start from it.')
        return f'origin/{self._base_branch}'

    def _onto_branch(self, box: Any, branch: str, prompt: str, *, base: str, must_continue: bool) -> str:
        """Stand on what is already pushed, and tell the agent what it holds; a branch not pushed yet starts from the
        chat's chosen base, or else where the tree was cloned. `base` is what the branch's own commits are counted
        from.
        """
        if box.fetch_branch(branch):
            if box.continue_branch(branch):
                self._say(f'Continuing {branch}')
            return self._with_branch_so_far(box, prompt, base)
        if must_continue:
            return self._after_deleted(box, branch, prompt, base=base)
        self._start_on_base(box)
        return prompt

    def _after_deleted(self, box: Any, branch: str, prompt: str, *, base: str) -> str:
        """Pushed work that could not be fetched. Refused while GitHub cannot be asked, rather than begun again from
        nothing. A branch GitHub says was deleted carries on from the work this tree still holds, on its own branch or
        in git's last copy of GitHub's, which the next push puts back; with none, it starts again from the base."""
        if box.branch_on_github(branch) is not False:
            raise BranchUnavailable(
                f'The work already pushed to {branch} could not be fetched, so this did not '
                'start: it would have begun again from nothing. Try again in a moment.',
            )
        if box.knows_branch(branch):
            box.continue_branch(branch)
        note = BranchSoFar.note(box, base)
        if note:
            self._say(f'{branch} was deleted on GitHub. Carrying on from the copy on this machine')
            return f'{prompt}\n\n{note}'
        if self._base_branch:
            box.start_on(self._base_branch)
        self._say(f'{branch} was deleted on GitHub. Starting again from {self._base_branch or "the default branch"}')
        return (
            f'{prompt}\n\n`{branch}` was deleted on GitHub and this machine has no copy of it, so the work done on it '
            'before is gone. You are starting again from the base branch.'
        )

    def _start_on_base(self, box: Any) -> None:
        if self._base_branch:
            box.start_on(self._base_branch)
            self._say(f'Starting from {self._base_branch}')

    @staticmethod
    def _with_branch_so_far(box: Any, prompt: str, base: str) -> str:
        note = BranchSoFar.note(box, base)
        return f'{prompt}\n\n{note}' if note else prompt

    def _merged(self, box: Any, branch: str) -> list[str]:
        """Merge the base in, as the teammate: the files it left in conflict."""
        self._say(f'Merging {self._merge_in} into {branch}')
        try:
            conflicts = box.merge_in(self._merge_in, author=self._author, email=self._email)
        except ContainerError as exc:
            logger.warning('sandbox run: could not merge %s into %s — %s', self._merge_in, branch, exc)
            raise BranchUnavailable(f'{self._merge_in} could not be merged into the branch.') from exc
        if conflicts is None:
            raise BranchUnavailable(f'{self._merge_in} could not be fetched, so the branch could not be brought up to date.')
        return conflicts

    @staticmethod
    def _left_in_conflict(box: Any, conflicts: list[str] | None) -> bool:
        """Whether a merge still holds markers. Asked on the way out of a run
        that is already failing, so a container that cannot answer counts as
        yes: nothing is saved, and the original failure is what is raised."""
        if not conflicts:
            return False
        try:
            return bool(box.unresolved(conflicts))
        except Exception:
            logger.warning('sandbox run: could not check the merge for markers', exc_info=True)
            return True

    def _land_reply(self, box: Any, branch: str, *, since: str) -> Any:
        """What a reply changed, committed and pushed while the session waits
        for the next message. A push refused is said and the session goes on:
        the work stays in the sandbox and goes out with the next reply.
        Answers with what is now pushed. The app the chat works on is saved
        first, whether the tree changed or not."""
        if self._app_work is not None:
            self._app_work.save(box, say=self._say)
        head = box.head_sha()
        try:
            head = self._commit(box) or head
            if head == since:
                return since
            yield {'kind': 'phase', 'name': 'landing'}
            self._push(box, branch)
        except GitError as exc:
            self._say(str(exc))
            return since
        yield {'kind': 'pushed', 'branch': branch, 'commit_sha': head}
        return head

    def _commit(self, box: Any) -> str:
        """What the agent left uncommitted, committed as the teammate. A
        refusal fails the run in words rather than reading as a run that
        changed nothing: the work is still in the kept container."""
        try:
            return box.commit_work(self._message, author=self._author, email=self._email)
        except ContainerError as exc:
            logger.warning('sandbox run: could not commit the work — %s', exc)
            raise GitError('The work could not be committed, so nothing was pushed. It is kept for the next attempt.') from exc

    def _push(self, box: Any, branch: str) -> None:
        """Push the tree to `branch`, unless it is there already: a chat session's last reply pushed it."""
        if box.has_pushed(branch):
            return
        self._say(f'Pushing {branch}')
        try:
            box.push(branch)
        except ContainerError as exc:
            # git's own words name the gate's address, grant and all, so only
            # what the far side said is shown: the gate's reason, when it gave one.
            logger.warning('sandbox run: the push of %s was refused', branch, exc_info=True)
            said = ' '.join(
                line.split('remote:', 1)[1].strip() for line in str(exc).splitlines() if 'remote:' in line
            ).strip()
            raise GitError(
                f'The push to {branch} was refused' + (f': {said}' if said else '.'),
            ) from exc

    def _say(self, line: str) -> None:
        if self._on_progress is not None:
            self._on_progress(line)

    # ── the run ────────────────────────────────────────────────────

    def _inbox_for(self, box: Any) -> Any:
        """The run's inbox, handing each message on with any app added to the chat meanwhile brought in."""
        if self._inbox is None or self._app_work is None:
            return self._inbox
        from apps.studio_apps.builds.app_chat_inbox import AppChatInbox

        return AppChatInbox(self._inbox, self._app_work, box, say=self._say)

    def _steps(self, box: Any, prompt: str, *, agent_tools_url: str = '', base: str = '', branch: str = '') -> Any:
        """The agent's own steps, and what it said at the end.

        Its `done` is swallowed rather than passed on. `ClaudeCode`
        ends its stream with one, and whoever follows this stops at
        the first `done` they see — so letting the agent's through
        would end the run the moment it stopped typing, with the
        commit and the push still ahead of it.

        Each edit is followed by the file as it left it, read back from
        the sandbox, so its step shows the change before anything is pushed.
        """
        summary = ''
        edits = FileEdits(box, base)
        kwargs = self._spend.kwargs if self._spend is not None else {}
        pushed = box.head_sha()
        for event in box.agent.watch(
            cwd=box.cwd, write=True, prompt=prompt, inbox=self._inbox_for(box), agent_tools_url=agent_tools_url,
            session=self._session, persistent=self._persistent, github=self._github,
            working_style=self._working_style, unattended=self._unattended,
            more_dirs=self._app_work.dirs if self._app_work is not None else (), **kwargs,
        ):
            kind = event.get('kind')
            if kind == 'done':
                summary = (event.get('text') or '').strip()
                continue
            if kind in REPLY_PHASES:
                yield {'kind': 'phase', 'name': REPLY_PHASES[kind], 'refused': bool(event.get('refused'))}
                continue
            if kind == 'reply_end':
                pushed = yield from self._land_reply(box, branch, since=pushed)
                continue
            if kind == 'unresponsive':
                # Saved on the way out, like any run cut short.
                raise SessionUnresponsive()
            yield event
            change = edits.after(event)
            if change is not None:
                yield change
        return summary
