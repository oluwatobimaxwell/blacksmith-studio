"""`AppFolder` — one Studio app a code chat works on, in its sandbox: a folder beside the repository, brought in from
the app's latest save before the agent starts, and saved back as the app's newest after each reply, at the end of a
turn and before the sandbox sleeps. Saved straight from the sandbox into the bucket under a grant, so nothing of it
passes through the server.

A save newer than the folder's, from another chat or a restore, is merged into what the chat changed, never written
over it nor over the chat's work; clashes are left in the files for the agent to settle before the folder is saved."""

from __future__ import annotations

import logging
from collections.abc import Callable
from pathlib import Path
from typing import TYPE_CHECKING

from apps.studio_apps.exceptions import AppSourceMoved
from apps.studio_apps.models import App, AppSource
from apps.studio_apps.sources.app_source_access import AppSourceAccess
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

Say = Callable[[str], None]


class AppFolder:
    def __init__(self, session: ProjectSession, app: App, *, author: str, email: str, is_in: bool = False) -> None:
        self._session = session
        self._app = app
        self._author = author
        self._email = email
        self._folder = AgentSandbox.app_folder(app.key)
        #: Whether the folder is in the sandbox: once brought in, or taken to be for a save no run makes.
        self._is_in = is_in

    @classmethod
    def of_owner(cls, session: ProjectSession, app: App, *, is_in: bool = False) -> AppFolder:
        """Committed as the chat's owner, for a save no run makes."""
        from apps.sprints.services.task_work.step_context import StepContext

        author, email = StepContext.identity_of(session.user, fallback=session.user.get_username())
        return cls(session, app, author=author, email=email, is_in=is_in)

    @property
    def folder(self) -> Path | None:
        """Where the agent works on the app, once it is in."""
        return self._folder if self._is_in else None

    def ready(self, box: AgentSandbox, *, say: Say) -> str:
        """The app's folder brought in for a chat whose owner may still change the app: made from the latest save, or
        with a newer save merged into it; what the agent is told of it, or '' when it is left out."""
        refusal = AppSourceAccess.refusal(self._session.user, self._app)
        if refusal:
            self._left_out(box)
            say(f'{self._app.name} is left out of this reply: {refusal}')
            return ''
        try:
            clashes = self._brought_in(box, say)
        except ContainerError:
            logger.warning('app chat: could not bring %s into %s', self._app.pk, self._session.pk, exc_info=True)
            say(f"{self._app.name}'s code couldn't be brought in, so this reply works without it.")
            return ''
        self._is_in = True
        told = (
            f'\n\nYou are working on the Studio app {self._app.name}, in `{self._folder}`: beside the repository and '
            'never part of it, so never copy it into the repository. Follow its AGENTS.md. Studio saves the folder '
            'after each reply.'
        )
        if clashes:
            told += (
                f' Another chat saved {self._app.name} since this chat last did, and its changes clash with this '
                "chat's. Run `git status` in the folder to see the clashing files, settle each one and `git add` it (or "
                '`git rm` it) before anything else: the folder is not saved while git has any unresolved.'
            )
        return told

    def save(self, box: AgentSandbox, *, say: Say | None = None) -> bool:
        """The folder as the app's newest save, when it changed and its owner may still change the app. Never raises:
        False when what changed is not saved, so it stays in the sandbox for the next reply to save."""
        if not self._is_in or AppSourceAccess.refusal(self._session.user, self._app):
            return True
        try:
            return self._saved(box, say or (lambda line: None), merged=False)
        except Exception:
            logger.warning('app chat: could not save %s from %s', self._app.pk, self._session.pk, exc_info=True)
            if say is not None:
                say(
                    f"{self._app.name}'s code couldn't be saved just now. It's kept here and saved with the next reply."
                )
            return False

    def _brought_in(self, box: AgentSandbox, say: Say) -> bool:
        """Whether a newer save clashed with the chat's changes as it was merged in."""
        latest = AppSourceHistory.latest(self._app)
        save = str(latest.pk) if latest is not None else NO_SAVE
        held, since, clashing = box.app_mark(self._folder)
        if held == save or clashing:
            # A merge still waiting to be settled takes no other first: the next save merges the newer one.
            return clashing
        say(f'Bringing in {self._app.name}')
        if not held or latest is None:
            box.unpack_app(self._folder, AppSourceHistory().read_url(latest) if latest else '', save=save)
            return False
        return not self._merged(box, latest, since)

    def _saved(self, box: AgentSandbox, say: Say, *, merged: bool) -> bool:
        held, since, _ = box.app_mark(self._folder)
        if not held:
            return True
        packed = box.save_app(self._folder, PACKED, author=self._author, email=self._email, since=since)
        if packed is None:
            say(f"{self._app.name} isn't saved while it has clashes to settle.")
            return False
        head, size = packed
        if size is None:
            return True
        latest = AppSourceHistory.latest(self._app)
        if (str(latest.pk) if latest is not None else NO_SAVE) != held:
            return self._caught_up(box, say, latest, since, merged=merged)
        granted = UploadGrants().grant(
            user=self._session.user,
            purpose=UploadPurpose.APP_SOURCE,
            owner_id=str(self._app.pk),
            name=f'{self._app.key}.zip',
            content_type='application/zip',
            size=size,
        )
        box.put_file(PACKED, granted.put_url, content_type='application/zip')
        try:
            saved = AppSourceHistory().save(
                user=self._session.user,
                app=self._app,
                upload_id=str(granted.upload.pk),
                commit=head,
                based_on=None if held == NO_SAVE else held,
            )
        except AppSourceMoved as moved:
            return self._caught_up(box, say, moved.latest, since, merged=merged)
        box.saved_app_as(self._folder, str(saved.pk))
        self._send_saved()
        return True

    def _send_saved(self) -> None:
        """Tell the chat's Code tab the app has a newer save, to read its files again."""
        from apps.realtime_v2 import RealtimeBus
        from apps.sprints.utils.subject_ids import live_of

        try:
            RealtimeBus.task_live.publish(
                self._session.project_id, 'app_saved', app_id=str(self._app.pk), **live_of(self._session)
            )
        except Exception:
            logger.warning('app chat: could not say %s was saved', self._app.pk, exc_info=True)

    def _caught_up(self, box: AgentSandbox, say: Say, latest: AppSource | None, since: str, *, merged: bool) -> bool:
        """A save newer than the folder's, made meanwhile, merged in and the folder saved over it, once; False with the
        clashes left for the next reply."""
        if latest is not None and not merged and self._merged(box, latest, since):
            return self._saved(box, say, merged=True)
        say(
            f"{self._app.name} was saved in another chat meanwhile. This chat's changes are kept here for the next reply."
        )
        return False

    def _merged(self, box: AgentSandbox, latest: AppSource, since: str) -> bool:
        return box.merge_save(
            self._folder,
            AppSourceHistory().read_url(latest),
            save=str(latest.pk),
            since=since,
            author=self._author,
            email=self._email,
        )

    def _left_out(self, box: AgentSandbox) -> None:
        try:
            box.remove_app(self._folder)
        except ContainerError:
            logger.warning('app chat: could not remove %s from %s', self._app.pk, self._session.pk, exc_info=True)
