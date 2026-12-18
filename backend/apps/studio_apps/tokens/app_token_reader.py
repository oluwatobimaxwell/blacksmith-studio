"""`AppTokenReader` — the caller a token names, if all of it still holds."""

from __future__ import annotations

from django.contrib.auth import get_user_model

from apps.projects.access import ProjectAccess
from apps.studio_apps.models import AppInstallation
from apps.studio_apps.tokens.app_caller import AppCaller
from apps.studio_apps.tokens.app_token_signer import AppTokenSigner

__all__ = ['AppTokenReader']


class AppTokenReader:
    def caller(self, text: str) -> AppCaller | None:
        """None when the token is not good, the person is gone or can no longer reach the project, or the app is no
        longer on for it."""
        token = AppTokenSigner().read(text)
        if token is None:
            return None
        user = get_user_model().objects.filter(pk=token.user_id, is_active=True).first()
        project = ProjectAccess.projects_for(user).filter(pk=token.project_id).first() if user else None
        if project is None:
            return None
        installation = (
            AppInstallation.objects.on_for(project).select_related('version').filter(pk=token.installation_id).first()
        )
        if installation is None:
            return None
        return AppCaller(installation=installation, user=user, project=project, read_only=token.read_only, token=text)
