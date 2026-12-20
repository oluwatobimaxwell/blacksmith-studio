"""`AppDevRunner` — `blacksmith-apps dev` kept running in a code chat's sandbox for each app whose folder is in, so the
app's tab shows it as the chat works. Started as each turn has brought the folders in; never by the agent. It stops
with the sandbox, and when the chat no longer works on the app: the app's dev install stays, not running."""

from __future__ import annotations

import logging
from collections.abc import Iterable
from pathlib import Path
from typing import TYPE_CHECKING

from django.conf import settings

from apps.studio_apps.builds.chat_dev_keys import ChatDevKeys

if TYPE_CHECKING:
    from apps.sprints.models import ProjectSession
    from apps.studio_apps.models import App
    from services.developer.container import AgentSandbox

__all__ = ['AppDevRunner']

logger = logging.getLogger(__name__)


class AppDevRunner:
    def __init__(self, session: ProjectSession) -> None:
        self._session = session

    def start(self, box: AgentSandbox, folders: Iterable[Path]) -> None:
        """`dev` running for each folder, signed in with the chat's key; a box with none is given a new one. Never
        raises: an app whose `dev` could not start says so in its tab, as one not running."""
        folders = list(folders)
        if not folders:
            return
        organization = self._session.project.organization
        try:
            key = '' if box.has_dev_key() else ChatDevKeys.issue(self._session)
        except Exception:
            logger.warning('app dev: could not sign in dev in %s', self._session.pk, exc_info=True)
            return
        for folder in folders:
            try:
                box.start_dev(
                    folder,
                    studio_url=settings.APPS_DEV_STUDIO_URL,
                    workspace_id=str(organization.pk),
                    workspace_name=organization.name,
                    key=key,
                )
                key = ''
            except Exception:
                logger.warning('app dev: could not start dev for %s in %s', folder, self._session.pk, exc_info=True)

    def stop(self, box: AgentSandbox, app: App) -> None:
        """The app's `dev` stopped. Never raises."""
        from services.developer.container import AgentSandbox

        try:
            box.stop_dev(AgentSandbox.app_folder(app.key))
        except Exception:
            logger.warning('app dev: could not stop dev for %s in %s', app.pk, self._session.pk, exc_info=True)
