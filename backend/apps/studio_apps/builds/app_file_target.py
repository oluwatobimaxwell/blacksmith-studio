"""`AppFileTarget` — a file of a Studio app a person saved in a chat's Code tab: written into the app's folder in the
chat's sandbox, brought in first when it is not yet, then the folder saved as the app's newest, as a reply's changes
are. The file is named by its sha256 as it was opened from the app's latest save, so an edit made meanwhile by the agent
or another chat is never written over."""

from __future__ import annotations

from typing import TYPE_CHECKING, Any

from apps.studio_apps.builds.app_folder import AppFolder
from apps.studio_apps.models import App
from apps.studio_apps.sources.app_source_access import AppSourceAccess
from services.developer.container.file_save import FAILED, SAVED

if TYPE_CHECKING:
    from apps.sprints.models import ProjectSession

__all__ = ['AppFileTarget']


class AppFileTarget:
    def __init__(self, session: ProjectSession, app: App) -> None:
        self._folder = AppFolder.of_owner(session, app)

    @staticmethod
    def refusal(subject: Any, app_id: Any, user: Any) -> str:
        """Why `user` may not save a file of the app in this chat, or ''."""
        from apps.sprints.models import ProjectSession

        app = (
            App.objects.select_related('publisher').filter(pk=app_id, chats=subject).first()
            if isinstance(subject, ProjectSession)
            else None
        )
        if app is None:
            return "This chat doesn't work on that app."
        return AppSourceAccess.refusal(user, app) or ''

    def root(self, box: Any) -> str | None:
        self._folder.ready(box, say=lambda line: None)
        return str(self._folder.folder) if self._folder.folder is not None else None

    def after(self, machine: Any, box: Any, path: str, data: bytes, outcome: str) -> str:
        """Saved as the app's newest; FAILED when the folder could not be saved, which the sandbox keeps until it is."""
        from apps.sandboxes.services.sandbox_service import SandboxService

        if outcome != SAVED:
            return outcome
        return SAVED if SandboxService().save_apps(machine, box, saved=self._folder.save(box)) else FAILED
