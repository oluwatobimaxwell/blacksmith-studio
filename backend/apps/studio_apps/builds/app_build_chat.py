"""`AppBuildChat` — a Studio app made and added to a code chat, from the chat or with a new chat opened on it; or a
new code chat opened on one of the workspace's apps."""

from __future__ import annotations

from typing import Any

from django.db import transaction

from apps.sprints.models import ProjectSession
from apps.sprints.services.chats.project_session_service import ProjectSessionService
from apps.sprints.services.exceptions import TaskMutationError
from apps.sprints.utils.enums.project_session_kind import ProjectSessionKind
from apps.studio_apps.builds.app_builds import AppBuilds
from apps.studio_apps.builds.app_starter import AppStarter
from apps.studio_apps.exceptions import AppRefused
from apps.studio_apps.models import App

__all__ = ['AppBuildChat']


class AppBuildChat:
    @staticmethod
    def start_in(session: ProjectSession, user: Any, *, name: str, key: str) -> App:
        """A new app made in the chat's project and added to the chat."""
        with transaction.atomic():
            app = AppStarter.start(user, session.project, name=name, key=key)
            AppBuilds.add(session, user, app.pk)
        return app

    def start(self, user: Any, project: Any, *, name: str, key: str, brief: str) -> ProjectSession:
        """A new app made in `project`, and a new code chat there building it from `brief`; neither when the brief is
        refused, as with no repository or no credit to reply with."""
        try:
            with transaction.atomic():
                session = self._new_chat(user, project)
                self.start_in(session, user, name=name, key=key)
                if brief.strip():
                    ProjectSessionService().send(session, author=user, body=brief)
        except TaskMutationError as refused:
            raise AppRefused(str(refused)) from refused
        return session

    def open(self, user: Any, project: Any, app_id: Any) -> ProjectSession:
        """A new code chat in `project` on one of its workspace's apps that `user` may change."""
        with transaction.atomic():
            return AppBuilds().add(self._new_chat(user, project), user, app_id)

    @staticmethod
    def _new_chat(user: Any, project: Any) -> ProjectSession:
        return ProjectSessionService().start(project, user, ProjectSessionKind.AGENT)
