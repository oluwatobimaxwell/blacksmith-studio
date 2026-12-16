"""`ChatHistory` — the ticket's chat so far, for a session that starts without it."""

from __future__ import annotations

from django.utils.dateparse import parse_datetime

from apps.sprints.models import TaskMessage, TaskRun
from apps.sprints.utils.enums import TaskRunKind
from apps.sprints.services.task_work.asked_question import AskedQuestion
from apps.sprints.services.task_work.given_answer import GivenAnswer
from apps.sprints.services.task_work.presented_plan import PresentedPlan
from apps.sprints.services.task_work.run_trail_archive import RunTrailArchive
from apps.sprints.utils.subject_ids import chat_ids_of

__all__ = ['ChatHistory']

#: Past this, the oldest of it goes first: the latest exchanges matter most.
MAX_CHARS = 8_000
#: What the teammate said in each earlier session, at most.
SAID_PER_RUN = 20


class ChatHistory:
    """What the developer and the teammate said before this session, oldest
    first, written as a transcript. A session normally carries its own on
    from the last; this is what a session is told when that could not be
    kept, so the conversation still goes on from where it was."""

    def before(self, run: TaskRun) -> str:
        """The chat before `run`, or '' on a ticket nothing was said on."""
        entries = self._messages(run) + self._replies(run)
        lines = [f'{who}: {text.strip()}' for _, who, text in sorted(entries, key=lambda entry: entry[0])]
        kept: list[str] = []
        size = 0
        for line in reversed(lines):
            size += len(line) + 2
            if size > MAX_CHARS:
                break
            kept.append(line)
        return '\n\n'.join(reversed(kept))

    @staticmethod
    def _messages(run: TaskRun) -> list[tuple]:
        said = TaskMessage.objects.filter(**chat_ids_of(run), delivered_at__isnull=False, created_at__lt=run.created_at)
        return [(message.created_at, 'Developer', message.body) for message in said]

    @staticmethod
    def _replies(run: TaskRun) -> list[tuple]:
        """What the teammate said in each earlier session, and what the developer answered on its cards, each at the
        time it was said, so the developer's messages fall between its replies."""
        from services.developer.progress.trail import ANSWER, ASK, PLAN, SAID

        earlier = TaskRun.objects.filter(**chat_ids_of(run), kind=TaskRunKind.TURN, created_at__lt=run.created_at)
        archive = RunTrailArchive()
        replies = []
        for each in earlier:
            began = each.started_at or each.created_at
            said = [step for step in archive.steps(each) if step.get('kind') in (SAID, ASK, PLAN, ANSWER)][-SAID_PER_RUN:]
            replies += [
                (
                    (step.get('at') and parse_datetime(step['at'])) or began,
                    'Developer' if step.get('kind') == ANSWER else 'You',
                    ChatHistory._words(step),
                )
                for step in said
            ]
        return replies

    @staticmethod
    def _words(step: dict) -> str:
        from services.developer.progress.trail import ANSWER, ASK, PLAN

        reader = {ASK: AskedQuestion, PLAN: PresentedPlan, ANSWER: GivenAnswer}.get(step.get('kind'))
        return reader.as_text(step['line']) if reader else step['line']
