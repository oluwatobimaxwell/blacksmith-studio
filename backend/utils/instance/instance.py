"""`Instance`: what this deployment runs, read from its settings in one place.

A self-hosted Blacksmith Studio runs the team app alone (`INSTANCE_APPS=team`);
our own deployment runs all three. Which apps are on decides which app a link
opens in and which kinds of workspace can be made.
"""

from __future__ import annotations

from django.conf import settings

from utils.instance.instance_app import InstanceApp


class Instance:
    #: Every app, for a deployment that names none it knows.
    ALL_APPS: tuple[InstanceApp, ...] = tuple(InstanceApp)

    @staticmethod
    def is_self_hosted() -> bool:
        """A self-hosted Studio, set up in the wizard. It is the one deployment
        that counts AI usage rather than selling it."""
        from apps.billing.mode import is_usage_mode

        return is_usage_mode()

    @classmethod
    def enabled_apps(cls) -> tuple[InstanceApp, ...]:
        """The apps `INSTANCE_APPS` names, in a fixed order. Unknown names are
        dropped; a setting that names no known app means every app, so a typo
        cannot leave a deployment with nothing to open."""
        named = {part.strip().lower() for part in str(getattr(settings, 'INSTANCE_APPS', '')).split(',')}
        apps = tuple(app for app in InstanceApp if app.value in named)
        return apps or cls.ALL_APPS

    @classmethod
    def is_app_enabled(cls, app: InstanceApp) -> bool:
        return app in cls.enabled_apps()

    @classmethod
    def workspace_kinds(cls) -> tuple[str, ...]:
        """The kinds of workspace that can be made: those whose app is on."""
        from apps.organizations.enums import OrganizationKind, WorkspaceApp

        app_of = {WorkspaceApp.TEAM: InstanceApp.TEAM, WorkspaceApp.MAIN: InstanceApp.USER}
        return tuple(kind.value for kind in OrganizationKind if cls.is_app_enabled(app_of[kind.app]))

    @classmethod
    def offers_kind(cls, kind: str) -> bool:
        return kind in cls.workspace_kinds()
