"""`AppTokenIssuer` — giving an app's screen a token to act for the person using it."""

from __future__ import annotations

from datetime import datetime
from typing import Any

from apps.studio_apps.exceptions import AppRefused
from apps.studio_apps.models import AppInstallation
from apps.studio_apps.tokens.app_caller import AppCaller
from apps.studio_apps.tokens.app_token import AppToken
from apps.studio_apps.tokens.app_token_signer import AppTokenSigner

__all__ = ['AppTokenIssuer']


class AppTokenIssuer:
    def for_person(self, *, user: Any, project: Any, installation_id: str, read_only: bool) -> tuple[str, datetime]:
        """For an app on for the project, which the person can reach: the caller has checked that."""
        if not AppInstallation.objects.on_for(project).filter(pk=installation_id).exists():
            raise AppRefused('This app is not on for this project.')
        return AppTokenSigner().issue(
            AppToken(installation_id=installation_id, user_id=user.pk, project_id=str(project.pk), read_only=read_only)
        )

    def caller_for(self, *, user: Any, project: Any, installation: AppInstallation) -> AppCaller:
        """An agent calling the app's tool for the person whose chat it is, in a project they reach and the app is on
        for: the caller has checked both."""
        token, _ = AppTokenSigner().issue(
            AppToken(installation_id=str(installation.pk), user_id=user.pk, project_id=str(project.pk), read_only=False)
        )
        return AppCaller(installation=installation, user=user, project=project, read_only=False, token=token)
