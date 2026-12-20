"""`AppBuilds` — which of its workspace's Studio apps a code chat works on. Any number, and any number of chats on one
app: each save is the app's newest, the last ones kept, and a chat brings in another's newer save as its next turn
starts."""

from __future__ import annotations

from typing import Any

from apps.sprints.models import ProjectSession
from apps.studio_apps.exceptions import AppRefused
from apps.studio_apps.models import App
from apps.studio_apps.sources.app_source_access import AppSourceAccess

__all__ = ['AppBuilds']


class AppBuilds:
    @staticmethod
    def add(session: ProjectSession, user: Any, app_id: Any) -> ProjectSession:
        """The chat set to work on the app too: one of its project's workspace's own, that `user` may change."""
        app = (
            App.objects.select_related('publisher')
            .filter(pk=app_id, publisher_id=session.project.organization_id)
            .first()
        )
        refusal = AppSourceAccess.refusal(user, app)
        if refusal:
            raise AppRefused(refusal)
        session.apps.add(app)
        return session

    @staticmethod
    def remove(session: ProjectSession, app_id: Any) -> ProjectSession:
        """The chat set to work on the app no longer. Its folder stays in the sandbox, saved, and is brought up to date
        if the chat works on it again. Refused while the chat's sandbox holds app changes not yet saved: they are saved
        only for the apps the chat still works on."""
        if session.sandboxes.filter(holds_unsaved_apps=True).exists():
            raise AppRefused(
                "This chat has app changes that couldn't be saved yet. Send it another message to save them, then "
                'remove the app.'
            )
        session.apps.remove(*session.apps.filter(pk=app_id))
        return session
