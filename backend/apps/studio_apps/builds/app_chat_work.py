"""`AppChatWork` — every Studio app a code chat works on, in its sandbox: each app's folder beside the repository,
brought in before the agent starts and saved back after each reply, at the end of a turn and before the sandbox
sleeps."""

from __future__ import annotations

from collections.abc import Callable
from pathlib import Path
from typing import TYPE_CHECKING

from apps.sprints.utils.subject_ids import apps_of
from apps.studio_apps.builds.app_folder import AppFolder

if TYPE_CHECKING:
    from apps.sprints.models import ProjectSession
    from services.developer.container import AgentSandbox

__all__ = ['AppChatWork']


class AppChatWork:
    def __init__(self, folders: list[AppFolder]) -> None:
        self._folders = folders

    @classmethod
    def of(cls, session: ProjectSession, *, author: str, email: str) -> AppChatWork | None:
        """The chat's work on its apps; None for a chat on none."""
        apps = apps_of(session)
        return cls([AppFolder(session, app, author=author, email=email) for app in apps]) if apps else None

    @classmethod
    def of_owner(cls, session: ProjectSession) -> AppChatWork | None:
        """Committed as the chat's owner, for a save no run makes, as one before the sandbox sleeps: every folder
        taken to be in."""
        from apps.sprints.services.task_work.step_context import StepContext

        author, email = StepContext.identity_of(session.user, fallback=session.user.get_username())
        apps = apps_of(session)
        folders = [AppFolder(session, app, author=author, email=email, is_in=True) for app in apps]
        return cls(folders) if folders else None

    @property
    def dirs(self) -> tuple[Path, ...]:
        """The folders the agent works in beside the tree: each app's that is in."""
        return tuple(each.folder for each in self._folders if each.folder is not None)

    def ready(self, box: AgentSandbox, *, say: Callable[[str], None]) -> str:
        """Each app's folder brought in; what the agent is told of them."""
        return ''.join(each.ready(box, say=say) for each in self._folders)

    def save(self, box: AgentSandbox, *, say: Callable[[str], None] | None = None) -> bool:
        """Each app's folder saved, when it changed. Never raises: False when any change is not saved."""
        return all([each.save(box, say=say) for each in self._folders])
