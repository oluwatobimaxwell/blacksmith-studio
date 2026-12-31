"""`ChatCodebases` — the codebases a code chat's Code tab can show: its project's repository, each Studio app the chat
works on, and, for someone who may change them, the workspace's other apps switched on for the project or made in it, which picking
adds to the chat."""

from __future__ import annotations

from typing import TYPE_CHECKING, Any

from django.db.models import Q

from apps.studio_apps.models import App, AppInstallation
from apps.studio_apps.models.enums.codebase_kind import CodebaseKind
from apps.studio_apps.sources.app_icon_keeper import AppIconKeeper
from apps.studio_apps.sources.app_source_access import AppSourceAccess

if TYPE_CHECKING:
    from apps.projects.models import Project
    from apps.sprints.models import ProjectSession

__all__ = ['ChatCodebases']


class ChatCodebases:
    @classmethod
    def of(cls, session: ProjectSession, user: Any) -> list[dict[str, Any]]:
        return cls._listed(session.project, list(session.apps.all()), user)

    @classmethod
    def for_new(cls, project: Project, user: Any) -> list[dict[str, Any]]:
        """A new chat's, before its first message makes it: the repository, and the apps it could work on."""
        return cls._listed(project, [], user)

    @classmethod
    def _listed(cls, project: Project, chat_apps: list[App], user: Any) -> list[dict[str, Any]]:
        taken = {app.pk for app in chat_apps}
        installed = AppInstallation.objects.on_for(project).values('app_id')
        others = (
            App.objects.filter(publisher_id=project.organization_id, developer__isnull=True)
            .filter(Q(pk__in=installed) | Q(made_in=project))
            .exclude(pk__in=taken)
            .select_related('publisher')
            .order_by('name')
        )
        addable = list(others) if AppSourceAccess.may_change(user, project.organization) else []
        return [
            {'id': None, 'key': '', 'kind': CodebaseKind.REPOSITORY, 'name': 'Repository', 'on_chat': True, 'logo_url': ''},
            *(cls._app(app, on_chat=True) for app in chat_apps),
            *(cls._app(app, on_chat=False) for app in addable),
        ]

    @staticmethod
    def _app(app: App, *, on_chat: bool) -> dict[str, Any]:
        return {
            'id': app.pk,
            'key': app.key,
            'kind': CodebaseKind.APP,
            'name': app.name,
            'on_chat': on_chat,
            'logo_url': AppIconKeeper.url_of(app),
        }
