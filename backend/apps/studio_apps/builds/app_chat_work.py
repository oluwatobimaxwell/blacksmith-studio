"""`AppChatWork` — every Studio app a code chat works on, in its sandbox: each app's folder beside the repository,
brought in before the agent starts and saved back after each reply, at the end of a turn and before the sandbox
sleeps."""

from __future__ import annotations

from collections.abc import Callable
from pathlib import Path
from typing import TYPE_CHECKING

from apps.studio_apps.builds.app_folder import AppFolder

if TYPE_CHECKING:
    from apps.sprints.models import ProjectSession
    from services.developer.container import AgentSandbox

__all__ = ['AppChatWork']


class AppChatWork:
    def __init__(
        self, folders: list[AppFolder], *, session: ProjectSession | None = None, author: str = '', email: str = ''
    ) -> None:
        self._folders = folders
        #: For a run's work: the chat, its apps taken only as the run brings them in, under its lease.
        self._session = session
        self._author = author
        self._email = email

    @classmethod
    def of(cls, session: ProjectSession, *, author: str, email: str) -> AppChatWork | None:
        """A run's work on the chat's apps; None for a chat on none. Which apps is decided as the run brings them in,
        once it holds the sandbox, so an app taken off the chat meanwhile is never half worked on."""
        return cls([], session=session, author=author, email=email) if session.apps.exists() else None

    @classmethod
    def of_owner(cls, session: ProjectSession) -> AppChatWork | None:
        """Committed as the chat's owner, for a save no run makes, as one before the sandbox sleeps: every folder
        taken to be in."""
        folders = [AppFolder.of_owner(session, app, is_in=True) for app in session.apps.all()]
        return cls(folders) if folders else None

    @property
    def dirs(self) -> tuple[Path, ...]:
        """The folders the agent works in beside the tree: each app's that is in."""
        return tuple(each.folder for each in self._folders if each.folder is not None)

    def ready(self, box: AgentSandbox, *, say: Callable[[str], None]) -> str:
        """Each app's folder brought in, the chat's apps taken as they are now, and `dev` running for each that is in;
        what the agent is told of them."""
        if self._session is None:
            return ''.join(each.ready(box, say=say) for each in self._folders)
        from apps.studio_apps.builds.app_builds import AppBuilds
        from apps.studio_apps.builds.app_dev_runner import AppDevRunner

        apps = AppBuilds.taken_for_run(self._session)
        self._folders = [AppFolder(self._session, app, author=self._author, email=self._email) for app in apps]
        told = ''.join(each.ready(box, say=say) for each in self._folders)
        AppDevRunner(self._session).start(box, self.dirs)
        return told

    def save(self, box: AgentSandbox, *, say: Callable[[str], None] | None = None) -> bool:
        """Each app's folder saved, when it changed. Never raises: False when any change is not saved."""
        return all([each.save(box, say=say) for each in self._folders])
