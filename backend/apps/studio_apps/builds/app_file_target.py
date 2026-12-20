"""`AppFileTarget` — a file of a Studio app a person saved in a chat's Code tab: written into the app's folder in the
chat's sandbox, brought in first when it is not yet, then the folder saved as the app's newest, as a reply's changes
are. The file is named by its sha256 as it was opened from the app's latest save, so an edit made meanwhile by the agent
or another chat is never written over.

The sandbox is leased for the whole save, beside any run, under the lock removing an app takes: a removal either lands
first, and the save is refused, or waits for the save's outcome to be sent. The app's folder is held as long, so a turn's
save of it waits for this one to be written and saved."""

from __future__ import annotations

from contextlib import ExitStack
from typing import TYPE_CHECKING, Any

from django.db import transaction

from apps.sandboxes.enums import OperationKind
from apps.sandboxes.services.file_saves import NO_MACHINE
from apps.studio_apps.builds.app_builds import AppBuilds
from apps.studio_apps.builds.app_folder import AppFolder
from apps.studio_apps.models import App
from apps.studio_apps.sources.app_source_access import AppSourceAccess
from services.developer.container.file_save import CHANGED, FAILED, REFUSED, SAVED

if TYPE_CHECKING:
    from apps.sandboxes.models import SandboxOperation
    from apps.sprints.models import ProjectSession

__all__ = ['AppFileTarget']


class AppFileTarget:
    def __init__(self, session: ProjectSession, app: App, requester: Any) -> None:
        self._session = session
        self._app = app
        self._requester = requester
        self._folder = AppFolder.of_owner(session, app)
        self._operation: SandboxOperation | None = None
        self._held = ExitStack()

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

    def hold(self, save_id: str) -> tuple[Any, Any] | str:
        """The chat's sandbox and a client for it, leased and the app's folder held until `let_go`; or why not: REFUSED
        once the chat no longer works on the app, or the person who asked or the chat's owner may no longer change it;
        NO_MACHINE when the sandbox is not up; FAILED while another save of the app outlasts the wait."""
        from apps.sandboxes.services.sandbox_service import SandboxService

        with transaction.atomic():
            AppBuilds.lock(self._session)
            if not self._session.apps.filter(pk=self._app.pk).exists() or any(
                AppSourceAccess.refusal(user, self._app) for user in (self._requester, self._session.user)
            ):
                return REFUSED
            held = SandboxService().share(self._session, kind=OperationKind.APP_SAVE, ref_id=save_id)
        if held is None:
            return NO_MACHINE
        self._operation, box = held
        if not self._held.enter_context(self._folder.holding()):
            return FAILED
        return self._operation.sandbox, box

    def let_go(self) -> None:
        """The folder and the lease let go. Called once the outcome is sent, and after any refusal of `hold`."""
        from apps.sandboxes.services.sandbox_service import SandboxService

        self._held.close()
        if self._operation is not None:
            SandboxService().release(self._operation)

    def root(self, box: Any) -> str | None:
        self._folder.ready(box, say=lambda line: None)
        return str(self._folder.folder) if self._folder.folder is not None else None

    def after(self, machine: Any, box: Any, path: str, data: bytes, outcome: str) -> str:
        """The folder saved as the app's newest, after a write and also when the machine's copy had moved on, so the
        latest save holds the copy the person is shown; FAILED when it could not be. The sandbox's flag is then set
        from every app the chat works on, not this one alone, with this app's folder let go first: each app's is taken
        in turn, and two saves of different apps must never wait on each other's."""
        from apps.sandboxes.services.sandbox_service import SandboxService

        if outcome not in (SAVED, CHANGED):
            return outcome
        service = SandboxService()
        saved = self._folder.save(box)
        self._held.close()
        if not saved:
            service.save_apps(machine, box, saved=False)
            return FAILED
        service.save_apps(machine, box)
        return outcome
