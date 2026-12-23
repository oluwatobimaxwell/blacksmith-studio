"""`ProjectUrls` — every link into one project, in the app it lives in.

There are two user-facing apps, and a project belongs to the one its
workspace is used in (`OrganizationKind.app`): a team's project to the
team app (`TEAM_APP_URL`), every other to the main app
(`FRONTEND_URL`). The choice is made here, once, from the project
itself, and a caller never picks a host or passes an id the project
already knows.

    urls = ProjectUrls(project)
    urls.sprint(sprint_id)
    urls.task(sprint_id, task_id)

A handler holding only the context's `project_id` uses
`ProjectUrls.for_id(project_id)`, which loads the project once for
every link the email builds.

With no project — deleted, or never known — every link is the
main app's home: a link that opens somewhere is better than one
built from ids that no longer resolve.
"""

from __future__ import annotations

import uuid
from functools import cached_property
from typing import TYPE_CHECKING, Any

from utils.url_path import join_url

from apps.notifications.utils.links import app_base

if TYPE_CHECKING:
    from apps.organizations.workspace import Workspace
    from apps.projects.models import Project

__all__ = ['ProjectUrls']


class ProjectUrls:
    def __init__(self, project: Project | None) -> None:
        self.project = project

    @classmethod
    def for_id(cls, project_id: Any) -> ProjectUrls:
        """For a project known only by id. Anything that is not a
        project id reads as no project, without a query."""
        from apps.projects.models import Project

        if not project_id:
            return cls(None)
        try:
            uuid.UUID(str(project_id))
        except ValueError:
            return cls(None)
        return cls(
            Project.objects.select_related('organization')
            .only('id', 'organization_id', 'organization__name', 'organization__kind')
            .filter(pk=project_id).first(),
        )

    @classmethod
    def for_context(
        cls, context: Any, project: Project | None = None,
    ) -> ProjectUrls:
        """For a notification: the project a handler already loaded
        (a sprint's, a doc's), else the one its context names."""
        if project is not None:
            return cls(project)
        return cls.for_id((context or {}).get('project_id'))

    # ── which app ─────────────────────────────────────────────────

    @cached_property
    def workspace(self) -> Workspace | None:
        from apps.organizations.workspace import Workspace

        return Workspace.for_project(self.project)

    @property
    def app(self) -> str:
        """The app this project's workspace is used in."""
        return self.workspace.app_url if self.workspace else app_base()

    # ── the project's pages ───────────────────────────────────────

    def home(self) -> str:
        return self._url(trailing_slash=True)

    def sprint(self, sprint_id: Any) -> str:
        return self._url('sprints', sprint_id)

    def board(self) -> str:
        return self._url('board')

    def task(self, sprint_id: Any, task_id: Any) -> str:
        return self._url('sprints', sprint_id, 'tasks', task_id)

    def documents(self) -> str:
        return self._url('docs')

    def document(self, document_id: Any) -> str:
        return self._url('docs', document_id)

    def growth(self) -> str:
        return self._url('growth')

    def preview(self) -> str:
        return self._url('settings', 'preview')

    def pending_signals(self) -> str:
        """The pending-signals queue sits inside the growth page."""
        return self.growth()

    def teammate(self, slug: str) -> str:
        """An agent teammate's 1:1, so a prompt to ask them about
        something lands in the conversation rather than on a menu."""
        return self._url('team', slug)

    def studio_chat(self, session_id: Any) -> str:
        """A studio chat."""
        return self._url('studio', session_id)

    def meeting(self, call_id: Any) -> str:
        return self._url('meetings', call_id)

    def meeting_live(self, call_id: Any) -> str:
        return self._url('meetings', call_id, 'live')

    # Two routes still on the legacy `/[project]/…` shape, which both
    # apps redirect from. Kept on it until the pages they open move.

    def conversation(self, conversation_id: Any) -> str:
        return self._legacy('conversations', conversation_id)

    def call(self, call_id: Any) -> str:
        return self._legacy('calls', call_id)

    # ── building ──────────────────────────────────────────────────

    def _url(self, *rest: Any, trailing_slash: bool = False) -> str:
        """`/[workspace]/projects/[project]/…` on the project's app."""
        workspace = self.workspace
        if workspace is None:
            return self.app
        return workspace.project_url(self.project, *rest, trailing_slash=trailing_slash)

    def _legacy(self, *rest: Any) -> str:
        if self.project is None:
            return self.app
        return join_url(self.app, self.project.id, *rest)
