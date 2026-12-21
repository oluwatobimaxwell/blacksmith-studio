"""`ChatCodebases` — the codebases a code chat's Code tab can show: its project's repository, each Studio app the chat
works on, and, for someone who may change them, the workspace's other apps switched on for the project or made in it, which picking
adds to the chat."""

from __future__ import annotations

from typing import TYPE_CHECKING, Any

from django.db.models import Q

from apps.studio_apps.models import App, AppInstallation
from apps.studio_apps.models.enums.codebase_kind import CodebaseKind
from apps.studio_apps.sources.app_source_access import AppSourceAccess

if TYPE_CHECKING:
    from apps.sprints.models import ProjectSession

__all__ = ['ChatCodebases']


class ChatCodebases:
    @staticmethod
    def of(session: ProjectSession, user: Any) -> list[dict[str, Any]]:
        chat_apps = list(session.apps.all())
        taken = {app.pk for app in chat_apps}
        installed = AppInstallation.objects.on_for(session.project).values('app_id')
        others = (
            App.objects.filter(publisher_id=session.project.organization_id, developer__isnull=True)
            .filter(Q(pk__in=installed) | Q(made_in=session.project))
            .exclude(pk__in=taken)
            .select_related('publisher')
            .order_by('name')
        )
        addable = list(others) if AppSourceAccess.may_change(user, session.project.organization) else []
        return [
            {'id': None, 'key': '', 'kind': CodebaseKind.REPOSITORY, 'name': 'Repository', 'on_chat': True},
            *({'id': app.pk, 'key': app.key, 'kind': CodebaseKind.APP, 'name': app.name, 'on_chat': True} for app in chat_apps),
            *({'id': app.pk, 'key': app.key, 'kind': CodebaseKind.APP, 'name': app.name, 'on_chat': False} for app in addable),
        ]
