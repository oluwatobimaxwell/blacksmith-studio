"""`ChatAppNotices` — what a code chat's open pages are told about its Studio apps: one saved, to read its files again;
the apps it works on changed, to read them again; or one to open in a tab beside the chat. Sent once the change is
committed, as every realtime message is."""

from __future__ import annotations

from apps.sprints.models import ProjectSession

__all__ = ['ChatAppNotices']


class ChatAppNotices:
    def __init__(self, session: ProjectSession) -> None:
        self._session = session

    def saved(self, app_id: str) -> None:
        self._send('app_saved', app_id=app_id)

    def changed(self) -> None:
        self._send('apps_changed')

    def open(self, key: str, route: str = '') -> None:
        """Its tab, on `route` when one is given."""
        self._send('open_app', app=key, route=route)

    def _send(self, action: str, **fields: str) -> None:
        from apps.realtime_v2 import RealtimeBus
        from apps.sprints.utils.subject_ids import live_of

        RealtimeBus.task_live.publish(self._session.project_id, action, **fields, **live_of(self._session))
