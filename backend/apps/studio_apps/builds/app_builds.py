"""`AppBuilds` — which of its workspace's Studio apps a code chat works on. Any number, and any number of chats on one
app: each save is the app's newest, the last ones kept, and a chat brings in another's newer save as its next turn
starts."""

from __future__ import annotations

from typing import Any

from django.db import transaction

from apps.sandboxes.models import Sandbox, SandboxOperation
from apps.sprints.models import ProjectSession
from apps.studio_apps.builds.chat_app_notices import ChatAppNotices
from apps.studio_apps.exceptions import AppRefused
from apps.studio_apps.models import App
from apps.studio_apps.sources.app_source_access import AppSourceAccess

__all__ = ['AppBuilds']


class AppBuilds:
    @staticmethod
    def add(session: ProjectSession, user: Any, app_id: Any) -> ProjectSession:
        """The chat set to work on the app too: one of its project's workspace's own, that `user` may change. With the
        chat's machine up, the app is brought in and its `dev` started now, not at the chat's next message."""
        from apps.studio_apps.tasks import start_app_dev

        app = (
            App.objects.select_related('publisher')
            .filter(pk=app_id, publisher_id=session.project.organization_id, developer__isnull=True)
            .first()
        )
        refusal = AppSourceAccess.refusal(user, app)
        if refusal:
            raise AppRefused(refusal)
        session.apps.add(app)
        machine = AppBuilds.machine_up(session)
        if machine is not None:
            transaction.on_commit(
                lambda: start_app_dev.delay(session_id=str(session.pk), app_id=str(app.pk), sandbox_id=str(machine.pk)),
                robust=True,
            )
        ChatAppNotices(session).changed()
        return session

    @staticmethod
    def machine_up(session: ProjectSession) -> Sandbox | None:
        """The chat's machine that is up, which an app added now has its `dev` started on at once; None while the chat
        has ended or sleeps, when the app waits for the chat to work again."""
        from apps.sandboxes.services.branch_sync import BranchSync

        return BranchSync.machine(session)

    @staticmethod
    def remove(session: ProjectSession, app_id: Any) -> ProjectSession:
        """The chat set to work on the app no longer. Its folder stays in the sandbox, saved, and is brought up to date
        if the chat works on it again. Refused while a run holds the chat's sandbox, or it holds app changes not yet
        saved: saves are made only for the apps the chat still works on. Its `dev` in the sandbox is stopped; its dev
        install stays, not running."""
        from apps.sandboxes.services.branch_sync import BranchSync
        from apps.studio_apps.services.app_dev_installs import AppDevInstalls
        from apps.studio_apps.tasks import stop_app_dev

        with transaction.atomic():
            AppBuilds.lock(session)
            if SandboxOperation.objects.filter(sandbox__session=session, ended_at__isnull=True).exists():
                raise AppRefused('This chat is working right now. Remove the app once it finishes.')
            if session.sandboxes.filter(holds_unsaved_apps=True).exists():
                raise AppRefused(
                    "This chat has app changes that couldn't be saved yet. Send it another message to save them, "
                    'then remove the app.'
                )
            app = session.apps.filter(pk=app_id).first()
            if app is None:
                return session
            session.apps.remove(app)
            machine = BranchSync.machine(session)
            if machine is not None:
                transaction.on_commit(
                    lambda: stop_app_dev.delay(
                        session_id=str(session.pk), app_id=str(app.pk), sandbox_id=str(machine.pk)
                    ),
                    robust=True,
                )
            transaction.on_commit(lambda: AppDevInstalls.end_chat(session, app.key), robust=True)
        ChatAppNotices(session).changed()
        return session

    @staticmethod
    def taken_for_run(session: ProjectSession) -> list[App]:
        """The apps a run works on, read once it holds the chat's sandbox and under the lock removing an app takes,
        so a removal either lands first or waits for the run to end."""
        with transaction.atomic():
            AppBuilds.lock(session)
            return list(session.apps.all())

    @staticmethod
    def lock(session: ProjectSession) -> None:
        """Taken by removing an app and by anything that leases the chat's sandbox to work on its apps, so either lands
        first and the other sees it."""
        ProjectSession.objects.select_for_update().filter(pk=session.pk).first()
