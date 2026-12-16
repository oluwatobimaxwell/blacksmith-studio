"""`RunInbox` — the developer's messages, asks and answers, for the chat session that is running.

Each message carries the ticket owner's GitHub access as it is when sent, so
connecting or renewing GitHub mid-session reaches the session's `gh`.

Asked by the transport on every event the session streams, so it looks
at the database at most once every `INTERVAL`. A message is passed in
only while the ticket's payer can afford another reply: one that cannot
stays waiting, and the page says why. Its files go with it as short-lived
links to the bucket, which the session saves where the agent can open them,
and its pictures with the lasting links the model is shown them by.
"""

from __future__ import annotations

import time
from typing import Callable

from services.developer.claude_code import InboxAnswer, InboxMessage, SentFile
from services.developer.sessions import SessionBucket

from apps.sprints.models import TaskMessage, TaskRun
from apps.sprints.services.chats.chat_picture_links import ChatPictureLinks
from apps.sprints.services.chats.task_message_service import TaskMessageService
from apps.sprints.services.task_work.run_answers import RunAnswers
from apps.sprints.services.task_work.run_signals import RunSignals
from apps.sprints.services.task_work.step_context import StepContext

__all__ = ['RunInbox']


class RunInbox:
    INTERVAL = 1.0

    def __init__(
        self,
        run: TaskRun,
        *,
        service: TaskMessageService | None = None,
        clock: Callable[[], float] = time.monotonic,
    ) -> None:
        self._run = run
        self._service = service or TaskMessageService()
        self._clock = clock
        #: When each of the session's stores was last read, by name: each at most once every `INTERVAL`.
        self._looked_at: dict[str, float] = {}
        self._signals = RunSignals(run.pk)
        self._answers = RunAnswers(run.pk)
        self._opening: list[SentFile] = []
        self._end_taken = False

    def waiting(self) -> list[InboxMessage]:
        """Messages sent since the session started, exactly as written, with their files."""
        if not self._due('messages'):
            return []
        waiting = list(self._service.waiting_for(self._run))
        if not waiting or not self._affordable():
            return []
        self._keep_grants_alive()
        return [InboxMessage(str(message.pk), self._spoken(message), tuple(self._files(message)), message.body) for message in waiting]

    def _due(self, store: str) -> bool:
        """Whether `store` may be read again: once every `INTERVAL`."""
        now = self._clock()
        last = self._looked_at.get(store)
        if last is not None and now - last < self.INTERVAL:
            return False
        self._looked_at[store] = now
        return True

    def _keep_grants_alive(self) -> None:
        """The developer is still talking to the session, so its grants are not allowed to lapse under it."""
        from apps.sandboxes.services.session_grants import SessionGrants

        SessionGrants().keep_alive(StepContext.subject(self._run))

    def delivered(self, message_id: str) -> None:
        self._service.deliver(message_id, self._run)

    def take(self) -> list[str]:
        """Everything waiting, delivered, in the developer's words: for the
        session's first prompt."""
        taken = list(self._service.waiting_for(self._run))
        for message in taken:
            self.delivered(str(message.pk))
        self._opening = [file for message in taken for file in self._files(message)]
        return [self._spoken(message) for message in taken]

    def opening_files(self) -> list[SentFile]:
        """The files sent with the messages `take` gave the session to open on."""
        return self._opening

    def _spoken(self, message: TaskMessage) -> str:
        """As written, after a note of the page it was sent from, when it was."""
        if not message.view:
            return message.body
        from apps.sprints.services.page_views import PageViews

        return PageViews.spoken(StepContext.project(self._run), message.view, message.body)

    @staticmethod
    def _files(message: TaskMessage) -> list[SentFile]:
        """Each of the message's files, by a link to it the session can fetch."""
        if not SessionBucket.configured():
            return []
        bucket = SessionBucket()
        return [
            SentFile(each.original_name, bucket.read_url(each.file.name), ChatPictureLinks.link(each))
            for each in message.attachments.all()
        ]

    def answers(self) -> list[InboxAnswer]:
        """The developer's answers to the agent's questions, at most once every `INTERVAL`. Never held back for
        credit: the reply they answer is already under way."""
        if not self._due('answers'):
            return []
        return [InboxAnswer(question, body) for question, body in self._answers.waiting().items()]

    def answer_handed_over(self, question: str) -> None:
        self._answers.handed_over(question)

    def take_interrupt(self) -> bool:
        return self._signals.take_interrupt()

    def take_end(self) -> bool:
        """The run's `end_asked_at`, read until it is set: once it is, the session has been told."""
        if self._end_taken:
            return False
        self._end_taken = TaskRun.objects.filter(pk=self._run.pk, end_asked_at__isnull=False).exists()
        return self._end_taken

    def _affordable(self) -> bool:
        from services.developer.spend import Spend

        return Spend.on(StepContext.project(self._run), user=StepContext.owner(self._run)).afford()
