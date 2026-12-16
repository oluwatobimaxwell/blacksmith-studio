"""`ChatQuestions` — the developer's answer to a question the agent asked inside its reply."""

from __future__ import annotations

from typing import TYPE_CHECKING

from apps.sprints.services.exceptions import TaskMutationError
from apps.sprints.services.runs.task_run_service import TaskRunService
from apps.sprints.services.task_work.run_answers import RunAnswers
from apps.sprints.services.chats.studio_notices import StudioNotices
from apps.sprints.services.chats.waiting_call import WaitingCall

if TYPE_CHECKING:
    from apps.sprints.models import ProjectSession, Task, TaskRun

__all__ = ['ChatQuestions']


class ChatQuestions:
    NOT_WAITING = 'Nothing is waiting on an answer right now.'
    WRONG_ANSWER = 'That answer does not fit what is waiting: a question takes answers, a plan an approval or a note.'

    def __init__(self, runs: TaskRunService | None = None) -> None:
        self._runs = runs or TaskRunService()

    def answer(self, subject: 'Task | ProjectSession', question: str, body: dict) -> 'TaskRun':
        """`body` handed to the reply waiting on `question`, the id of the agent's `AskUserQuestion` or `ExitPlanMode`
        call, when it fits that call."""
        run = self._runs.live_run_for(subject)
        if run is None or not self._runs.in_session(run):
            raise TaskMutationError(self.NOT_WAITING)
        call = WaitingCall.find(run.pk, question)
        if call is None:
            raise TaskMutationError(self.NOT_WAITING)
        if not call.fits(body):
            raise TaskMutationError(self.WRONG_ANSWER)
        RunAnswers(run.pk).give(question, body)
        if run.session_id is not None:
            StudioNotices.seen(run.session)
        return run
