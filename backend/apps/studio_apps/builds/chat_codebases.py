"""`ChatCodebases` — the codebases a code chat's Code tab can show: its project's repository, each Studio app the chat
works on, and, for someone who may change them, the workspace's other apps switched on for the project, which picking
adds to the chat."""

from __future__ import annotations

from typing import TYPE_CHECKING, Any

from apps.studio_apps.models import AppInstallation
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
        others = [
            installation.app
            for installation in AppInstallation.objects.on_for(session.project)
            .filter(app__publisher_id=session.project.organization_id, app__developer__isnull=True)
            .exclude(app_id__in=taken)
            .select_related('app__publisher')
            .order_by('app__name')
        ]
        addable = [app for app in others if AppSourceAccess.refusal(user, app) is None]
        return [
            {'id': None, 'kind': CodebaseKind.REPOSITORY, 'name': 'Repository', 'on_chat': True},
            *({'id': app.pk, 'kind': CodebaseKind.APP, 'name': app.name, 'on_chat': True} for app in chat_apps),
            *({'id': app.pk, 'kind': CodebaseKind.APP, 'name': app.name, 'on_chat': False} for app in addable),
        ]
