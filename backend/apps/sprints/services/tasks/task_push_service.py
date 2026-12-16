"""`TaskPushService` — a ticket's or a project session's pushes, a reply at a time: written down as they happen, listed with what was asked for
them, and undone by asking the teammate."""

from __future__ import annotations

from dataclasses import dataclass

from apps.sprints.models import TaskMessage, TaskPush, TaskRun
from apps.sprints.utils.subject_ids import branch_of, runs_of, subject_of

__all__ = ['TaskPushService', 'TaskPushTurn']

#: What is said of a turn's ask, as a reminder of which turn it was.
ASKED_CHARS = 140


@dataclass(frozen=True)
class TaskPushTurn:
    push: TaskPush
    #: The developer's message the turn answered, cut short; empty when the turn was not asked for in the chat.
    asked: str


class TaskPushService:
    def record(self, run: TaskRun, *, branch: str, commit_sha: str) -> TaskPush | None:
        """A reply's push, with where the branch stood before it. Nothing for a push that moved nothing."""
        if not branch or not commit_sha:
            return None
        owner = runs_of(subject_of(run))
        last = TaskPush.objects.filter(**owner, branch=branch).first()
        if last is not None and last.commit_sha == commit_sha:
            return None
        return TaskPush.objects.create(
            **owner, run=run, branch=branch, commit_sha=commit_sha, before_sha=last.commit_sha if last else '',
        )

    def turns(self, subject) -> list[TaskPushTurn]:
        """The ticket's or the session's pushes on its branch, newest first, each with the message it answered: the
        latest the developer had sent before it."""
        branch = branch_of(subject)
        pushes = list(TaskPush.objects.filter(**runs_of(subject), branch=branch)) if branch else []
        if not pushes:
            return []
        asks = list(
            TaskMessage.objects.filter(**runs_of(subject), author__isnull=False, created_at__lte=pushes[0].created_at)
            .order_by('-created_at')
            .values_list('created_at', 'body'),
        )
        return [TaskPushTurn(push=push, asked=self._asked_before(asks, push)) for push in pushes]

    def get(self, subject, push_id: str) -> TaskPush | None:
        """One of the ticket's or the session's pushes on its branch, or None."""
        return TaskPush.objects.filter(**runs_of(subject), branch=branch_of(subject), pk=push_id).first()

    @staticmethod
    def undo_note(push: TaskPush, *, base: str) -> str:
        """The ask to undo one turn, as the developer would write it: the commits it pushed, and how to revert them."""
        start = push.before_sha or base
        return (
            f'Undo what you pushed in that turn: revert the commits from `{start[:12]}` to `{push.commit_sha[:12]}` '
            f'with `git revert --no-edit {start}..{push.commit_sha}`. Keep the work from any later turn, resolve '
            'anything that conflicts, check nothing broke, and push.'
        )

    @staticmethod
    def _asked_before(asks: list[tuple], push: TaskPush) -> str:
        for created_at, body in asks:
            if created_at <= push.created_at:
                text = ' '.join(str(body).split())
                return text if len(text) <= ASKED_CHARS else f'{text[: ASKED_CHARS - 1]}…'
        return ''
