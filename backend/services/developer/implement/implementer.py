"""`Implementer` — a teammate writing one ticket, watched as it goes.

The order of a run, and nothing else. It owns no git, no agent and no
credential: it asks a `RunWorkspace` where to work, an `AgentRunner`
to do the writing, and a `PatchLanding` to make the result a branch.
What is left here is the sequence and what each ending means, which is
the part worth being able to read in one screen.

Shaped as a generator rather than a call that returns, because the
whole point is that somebody is watching. Every phase says so as it
starts, the agent's own steps pass straight through, and the last
event carries the result — the same contract `ClaudeCode.watch` has,
so `InPlaceMessage.follow` can drive this without knowing it is any
different from a question.
"""

from __future__ import annotations

import logging
from typing import Any, Iterator

from apps.sprints.models import RunPhase

from services.developer.container import NotYet, RepoAccessRefused
from services.developer.github.repository import GitError, Repository
from services.developer.implement.handoff import RunHandoff
from services.developer.implement.landing import PatchLanding
from services.developer.implement.branch_so_far import BranchSoFar
from services.developer.implement.prompt import TurnPrompt
from services.developer.implement.result import ImplementPass
from services.developer.implement.runner import AgentRunner
from services.developer.implement.session_unresponsive import SessionUnresponsive
from services.developer.implement.target import RunTarget
from services.developer.implement.workspace import BranchUnavailable, RunWorkspace

__all__ = ['Implementer']

logger = logging.getLogger(__name__)


class Implementer:
    def __init__(
        self,
        *,
        task: Any,
        workspace: 'RunWorkspace | RunTarget',
        runner: AgentRunner,
        author: str,
        prompt: str | None = None,
        landing: PatchLanding | None = None,
    ) -> None:
        self._task = task
        self._prompt = prompt
        self._workspace = workspace
        self._runner = runner
        self._author = author
        # A runner that pushes for itself has no landing tree to land on.
        self._landing = landing or (None if runner.pushes else PatchLanding(
            tree=workspace.landing,
            branch=workspace.branch,
            remote_url=workspace.remote_url,
            author=author,
        ))

    def watch(self) -> Iterator[dict[str, Any]]:
        """Run it, one event per step, ending in `done`.

        Never raises. A generator that throws halfway leaves whoever
        is watching looking at the last line it managed, with no way
        to tell a slow step from a dead run — so every failure becomes
        a `done` carrying what went wrong.
        """
        try:
            yield from self._run()
        except NotYet as exc:
            # Not a failure: the node is full, or GitHub is catching up,
            # and this work is still entirely possible. It has to leave here as a `done`
            # like everything else, because whoever is following
            # swallows exceptions on purpose — a background job that
            # dies must not leave somebody staring at an opening line
            # forever. An exception raised through them is an
            # exception nobody ever sees.
            logger.info('implement: not yet — %s', exc)
            yield self._done(ImplementPass.refused(ImplementPass.BUSY, exc.WAITING))
        except SessionUnresponsive:
            yield self._done(ImplementPass.refused(
                ImplementPass.UNRESPONSIVE,
                f'The sandbox stopped responding, so the session was ended. {self._what_was_kept()}',
            ))
        except BranchUnavailable as exc:
            yield self._done(ImplementPass.refused(ImplementPass.NO_REPO, str(exc)))
        except RepoAccessRefused:
            logger.warning('implement: GitHub refused the repository', exc_info=True)
            yield self._done(ImplementPass.refused(ImplementPass.NO_REPO, RepoAccessRefused.ADVICE))
        except GitError as exc:
            # Its message is git's stderr, which names the remote; it is logged, not shown.
            logger.warning('implement: git refused — %s', exc)
            yield self._done(ImplementPass.refused(
                ImplementPass.FAILED, f'The repository would not take the change. {self._what_was_kept()}',
            ))
        except Exception:
            logger.exception('implement: run failed')
            yield self._done(ImplementPass.refused(
                ImplementPass.FAILED, f'Something went wrong while writing this. {self._what_was_kept()}',
            ))
        finally:
            self._workspace.discard()

    def _what_was_kept(self) -> str:
        """A runner that pushes as it goes saves unfinished work to the
        branch before it gives up, and its agent may have pushed already."""
        if self._runner.pushes:
            return 'Whatever was written so far is kept on the branch for the next attempt.'
        return 'Nothing has been pushed.'

    # ── the run ────────────────────────────────────────────────────

    def _prompt_for(self, workspace: Any) -> str:
        """What the agent is asked, and, on a branch pushed before, what
        is already on it. Read from the landing tree, which is the branch
        as last pushed whichever runner the agent works in."""
        prompt = self._prompt or TurnPrompt.build(
            title=self._task.title,
            description=self._task.description or '',
            code=self._task.code or '',
        )
        # A runner that pushes for itself reads the branch in its own
        # tree, and adds this there.
        if self._runner.pushes or not workspace.continued:
            return prompt
        so_far = BranchSoFar.note(Repository(workspace.landing), workspace.base)
        return f'{prompt}\n\n{so_far}' if so_far else prompt

    def _run(self) -> Iterator[dict[str, Any]]:
        workspace = self._workspace
        if not self._runner.pushes:
            yield log(
                f'Continuing {workspace.branch}' if workspace.continued
                else f'Working on {workspace.branch}, cut from {workspace.base}',
            )

        yield phase(RunPhase.WRITING)
        handoff: RunHandoff = yield from self._runner.watch(
            prompt=self._prompt_for(workspace), target=workspace,
        )

        if handoff.wrote_nothing:
            yield self._done(ImplementPass.refused(
                ImplementPass.NO_CHANGE,
                'I read the code but did not end up changing anything. '
                'Nothing has been pushed.',
            ), text=handoff.summary)
            return

        yield phase(RunPhase.LANDING)
        if handoff.pushed_sha:
            sha: str | None = handoff.pushed_sha
        else:
            yield log(f'Committing {handoff.patch}')
            sha = self._landing.land(handoff.patch, message=self._commit_message())
        if sha is None:
            yield self._done(ImplementPass.refused(
                ImplementPass.NO_CHANGE,
                'Nothing new since the last push, so nothing was pushed.',
            ))
            return

        yield log(f'Pushed {workspace.branch}')
        yield self._done(
            ImplementPass.wrote(
                branch=workspace.branch, commit_sha=sha,
                pr_number=None, pr_url='',
            ),
            text=handoff.summary,
        )

    def _commit_message(self) -> str:
        code = self._task.code or ''
        subject = f'{code}: {self._task.title}' if code else self._task.title
        return subject[:72]

    @staticmethod
    def _done(outcome: ImplementPass, *, text: str = '') -> dict[str, Any]:
        """The one `done` this run emits. `text` is what the agent
        said it did, which becomes the pull request's body."""
        return {
            'kind': 'done', 'ok': outcome.ok,
            'outcome': outcome, 'text': text,
        }


def phase(name: str) -> dict[str, Any]:
    """Where the run has got to, for a drawing rather than a reader.

    Structured rather than inferred from the log line beside it: those
    are written for a person and get reworded, and a route diagram
    that moved because somebody improved a sentence would be one
    nobody could trust.
    """
    return {'kind': 'phase', 'name': name}


def log(line: str) -> dict[str, Any]:
    """A phase of our own, in the shape the sidecar's own lines take,
    so whoever is watching cannot tell which came from where."""
    return {'kind': 'log', 'line': line}
