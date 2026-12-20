"""`AppChatWork` — every Studio app a code chat works on, in its sandbox: each app's folder beside the repository,
brought in before the agent starts, and one added to the chat meanwhile before the next message reaches it, and saved
back after each reply, at the end of a turn and before the sandbox sleeps."""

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
    def of(cls, session: ProjectSession, *, author: str, email: str) -> AppChatWork:
        """A run's work on the chat's apps, none yet maybe: one can be added while the run goes on. Which apps is
        decided as the run brings them in, once it holds the sandbox, so an app taken off the chat meanwhile is never
        half worked on."""
        return cls([], session=session, author=author, email=email)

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
        self._folders = []
        return self.ready_added(box, say=say)

    def ready_added(self, box: AgentSandbox, *, say: Callable[[str], None]) -> str:
        """The folder of each app added to the chat since, brought in as the next message reaches the agent; what it
        is told of them, with `dev` started for each."""
        if self._session is None:
            return ''
        # One that failed to come in is tried again, as if just added.
        self._folders = [each for each in self._folders if each.folder is not None]
        working = {each.app_id for each in self._folders}
        # Asked before each message: the lock is taken only when there is an app to bring in.
        if not self._session.apps.exclude(pk__in=working).exists():
            return ''
        from apps.studio_apps.builds.app_builds import AppBuilds
        from apps.studio_apps.builds.app_dev_runner import AppDevRunner

        added = [
            AppFolder(self._session, app, author=self._author, email=self._email)
            for app in AppBuilds.taken_for_run(self._session)
            if app.pk not in working
        ]
        self._folders += added
        told = ''.join(each.ready(box, say=say) for each in added)
        AppDevRunner(self._session).start(box, [each.folder for each in added if each.folder is not None])
        return told

    def save(self, box: AgentSandbox, *, say: Callable[[str], None] | None = None) -> bool:
        """Each app's folder saved, when it changed, and `dev` started again for any whose `dev` stopped, such as a new
        app's, which stops at once while its folder has no manifest yet. Never raises: False when any change is not
        saved."""
        saved = all([each.save(box, say=say) for each in self._folders])
        if self._session is not None:
            from apps.studio_apps.builds.app_dev_runner import AppDevRunner

            AppDevRunner(self._session).start(box, self.dirs)
        return saved
