"""`AppFolder` — one Studio app a code chat works on, in its sandbox: a folder beside the repository, brought in from
the app's latest save before the agent starts, and saved back as the app's newest after each reply, at the end of a
turn and before the sandbox sleeps. Saved straight from the sandbox into the bucket under a grant, so nothing of it
passes through the server."""

from __future__ import annotations

import logging
from collections.abc import Callable
from pathlib import Path
from typing import TYPE_CHECKING

from apps.studio_apps.models import App, AppSource
from apps.studio_apps.sources.app_source_history import AppSourceHistory
from apps.uploads.enums import UploadPurpose
from apps.uploads.services.upload_grants import UploadGrants
from services.developer.container import AgentSandbox, ContainerError

if TYPE_CHECKING:
    from apps.sprints.models import ProjectSession

__all__ = ['AppFolder']

logger = logging.getLogger(__name__)

#: Where the zip is packed inside the sandbox, outside the app's folder.
PACKED = '/tmp/app-source.zip'
#: What a folder made from no save is marked as.
NO_SAVE = 'none'


class AppFolder:
    def __init__(self, session: ProjectSession, app: App, *, author: str, email: str, is_in: bool = False) -> None:
        self._session = session
        self._app = app
        self._author = author
        self._email = email
        self._folder = AgentSandbox.app_folder(app.key)
        #: Whether the folder is in the sandbox: once brought in, or taken to be for a save no run makes.
        self._is_in = is_in

    @property
    def folder(self) -> Path | None:
        """Where the agent works on the app, once it is in."""
        return self._folder if self._is_in else None

    def ready(self, box: AgentSandbox, *, say: Callable[[str], None]) -> str:
        """The app's folder brought in, made anew when it is not the latest save, as after a restore or another
        chat's work, and kept when it is; what the agent is told of it, or '' when it could not be brought in."""
        latest = AppSourceHistory.latest(self._app)
        save = str(latest.pk) if latest is not None else NO_SAVE
        try:
            if box.app_save(self._folder) != save:
                say(f'Bringing in {self._app.name}')
                url = AppSourceHistory().read_url(latest) if latest is not None else ''
                box.unpack_app(self._folder, url, save=save)
        except ContainerError:
            logger.warning('app chat: could not bring %s into %s', self._app.pk, self._session.pk, exc_info=True)
            say(f"{self._app.name}'s code couldn't be brought in, so this reply works without it.")
            return ''
        self._is_in = True
        return (
            f'\n\nYou are working on the Studio app {self._app.name}, in `{self._folder}`: beside the repository and '
            'never part of it, so never copy it into the repository. Follow its AGENTS.md. Studio saves the folder '
            'after each reply.'
        )

    def save(self, box: AgentSandbox, *, say: Callable[[str], None] | None = None) -> AppSource | None:
        """The folder as the app's newest save, or None when nothing changed since the last, or it is not in. Never
        raises: what is not saved stays in the sandbox, and is saved with the next reply."""
        if not self._is_in:
            return None
        try:
            if not box.app_save(self._folder):
                # Never brought into this sandbox: nothing of it to save.
                return None
            return self._saved(box)
        except Exception:
            logger.warning('app chat: could not save %s from %s', self._app.pk, self._session.pk, exc_info=True)
            if say is not None:
                say(
                    f"{self._app.name}'s code couldn't be saved just now. It's kept here and saved with the next reply."
                )
            return None

    def _saved(self, box: AgentSandbox) -> AppSource | None:
        head, size = box.save_app(self._folder, PACKED, author=self._author, email=self._email)
        latest = AppSourceHistory.latest(self._app)
        if latest is not None and latest.commit == head:
            return None
        granted = UploadGrants().grant(
            user=self._session.user,
            purpose=UploadPurpose.APP_SOURCE,
            owner_id=str(self._app.pk),
            name=f'{self._app.key}.zip',
            content_type='application/zip',
            size=size,
        )
        box.put_file(PACKED, granted.put_url, content_type='application/zip')
        saved = AppSourceHistory().save(
            user=self._session.user, app=self._app, upload_id=str(granted.upload.pk), commit=head
        )
        box.saved_app_as(self._folder, str(saved.pk))
        return saved
