"""`StudioNotices` — tells a studio chat's developer when it needs them: the agent asked or has a plan, a reply
finished or failed, the reviewer finished. Each lands in the bell, and in the browser when they are away from the chat.

Best-effort: a notice that cannot be written never touches the run or the review it is about."""

from __future__ import annotations

import logging
from typing import TYPE_CHECKING, Any

if TYPE_CHECKING:
    from apps.github.models import ReviewRound

    from apps.sprints.models import ProjectSession, TaskRun

__all__ = ['StudioNotices']

logger = logging.getLogger(__name__)


class StudioNotices:
    def asking(self, run: 'TaskRun', line: str, *, is_plan: bool, ref: str) -> None:
        """The agent's question (`line`, its `AskUserQuestion` call) or plan waits on the developer."""
        from apps.notifications.enums import NotificationEvent

        from apps.sprints.services.task_work.asked_question import AskedQuestion

        text = 'Approve it or send it back.' if is_plan else AskedQuestion.first(line)
        self._send(run, NotificationEvent.STUDIO_CHAT_NEEDS_ANSWER, ref or str(run.pk), text=text, is_plan=is_plan)

    def moved(self, run: 'TaskRun', *, ended: bool) -> None:
        """A reply moved on. A hidden chat's artifact hears each move; anyone else only hears it end."""
        from apps.sprints.services.chats.artifact_chats import ArtifactChats

        if run.session_id is not None and run.session.hidden and not ended:
            ArtifactChats.moved(run)
        elif ended:
            self.ended(run)

    def ended(self, run: 'TaskRun') -> None:
        """A reply finished or failed. A stopped one tells nobody: they stopped it. A hidden chat's is told in its
        artifact instead."""
        from apps.notifications.enums import NotificationEvent
        from apps.sprints.services.chats.artifact_chats import ArtifactChats

        from apps.sprints.models import TaskRunState
        from apps.sprints.services.task_work.run_trail_archive import RunTrailArchive

        if run.session_id is not None and run.session.hidden:
            ArtifactChats().ended(run)
        elif run.state in (TaskRunState.SUCCEEDED, TaskRunState.NO_CHANGE):
            said = RunTrailArchive().said(run, 1)
            self._send(run, NotificationEvent.STUDIO_CHAT_REPLY_DONE, str(run.pk), text=said[0] if said else '')
        elif run.state == TaskRunState.FAILED:
            self._send(run, NotificationEvent.STUDIO_CHAT_STOPPED, str(run.pk), text=run.message or '')

    def reviewed(self, session: 'ProjectSession', round_: 'ReviewRound') -> None:
        """The reviewer approved the chat's pull request or asked for changes on it."""
        from apps.github.models import ReviewResult
        from apps.notifications.enums import NotificationEvent
        from apps.notifications.utils.snippet import snippet

        self._dispatch(
            session, NotificationEvent.STUDIO_CHAT_REVIEWED, str(round_.pk),
            text=session.title or '', pr_number=round_.pull_request.pr_number,
            approved=round_.result == ReviewResult.APPROVED, summary=snippet(round_.summary_text, limit=600),
        )

    @staticmethod
    def seen(session: 'ProjectSession') -> None:
        """The developer acted in the chat, so what it told them has been seen: no email follows."""
        from apps.notifications.services.receipts import NotificationReceipts

        try:
            NotificationReceipts(session.user).mark_read_where(context__session_id=str(session.pk))
        except Exception:
            logger.exception('studio notices: could not mark chat %s seen', session.pk)

    def _send(self, run: 'TaskRun', event: Any, key: str, **context: Any) -> None:
        if run.session_id is None:
            return
        self._dispatch(run.session, event, key, run_id=str(run.pk), **context)

    @staticmethod
    def _dispatch(session: 'ProjectSession', event: Any, key: str, **context: Any) -> None:
        from apps.notifications.services import NotificationDispatcher

        if session.hidden:
            return

        try:
            NotificationDispatcher().dispatch(
                user=session.user, event=event, subject_id=f'{session.pk}:{key}',
                context={
                    'project_id': str(session.project_id), 'session_id': str(session.pk),
                    'chat': session.title or '', **context,
                },
            )
        except Exception:
            logger.exception('studio notices: could not send %s for chat %s', event, session.pk)
