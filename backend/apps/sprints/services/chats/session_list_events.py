"""`SessionListEvents`: tells the person one of their chats came, went, or was named or sent to, so the lists of
their chats read again without a reload."""

from __future__ import annotations

from apps.realtime_v2.bus import RealtimeBus

from apps.sprints.models import ProjectSession

__all__ = ['SessionListEvents']


class SessionListEvents:
    @staticmethod
    def changed(session: ProjectSession) -> None:
        RealtimeBus.project_session.publish(
            session.user_id, 'listed', project_id=str(session.project_id), kind=session.kind, session_id=str(session.pk),
        )
