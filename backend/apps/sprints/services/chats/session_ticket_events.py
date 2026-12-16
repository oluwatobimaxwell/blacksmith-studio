"""`SessionTicketEvents`: tells the person a ticket was added to one of their chats, so its tickets read again."""

from __future__ import annotations

from apps.realtime_v2.bus import RealtimeBus

from apps.sprints.models import ProjectSession

__all__ = ['SessionTicketEvents']


class SessionTicketEvents:
    @staticmethod
    def changed(session: ProjectSession) -> None:
        RealtimeBus.project_session.publish(
            session.user_id, 'tickets_changed', project_id=str(session.project_id), session_id=str(session.pk),
        )
