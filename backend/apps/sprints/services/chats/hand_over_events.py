"""`HandOverEvents`: tells the person a teammate's plain chat handed work to Claude Code, a new chat of theirs or a
ticket's own studio chat, so the studio panel beside the page turns to it."""

from __future__ import annotations

from apps.realtime_v2.bus import RealtimeBus

from apps.sprints.models import ProjectSession, Task

__all__ = ['HandOverEvents']


class HandOverEvents:
    @staticmethod
    def to_session(session: ProjectSession) -> None:
        RealtimeBus.project_session.publish(
            session.user_id, 'handed_over', project_id=str(session.project_id), kind=session.kind, session_id=str(session.pk),
        )

    @staticmethod
    def to_ticket(task: Task, user) -> None:
        RealtimeBus.project_session.publish(
            user.pk, 'handed_over', project_id=str(task.sprint.project_id), kind='task', task_id=str(task.pk),
        )
