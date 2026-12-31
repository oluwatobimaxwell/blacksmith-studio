"""`AppDevInstalls` — apps run from a developer's machine by `blacksmith-apps dev`, kept as apps of their own."""

from __future__ import annotations

import logging
from datetime import timedelta
from typing import Any, ClassVar

from django.db import transaction
from django.db.models import Q
from django.utils import timezone

from apps.studio_apps.agent_tools.app_tool_catalog import AppToolCatalog
from apps.studio_apps.builds.chat_dev_keys import ChatDevKeys
from apps.studio_apps.bundles import Bundle, BundleSkills
from apps.studio_apps.exceptions import AppRefused
from apps.studio_apps.grants import AppGrant
from apps.studio_apps.manifests import ManifestReader
from apps.studio_apps.models import (
    App,
    AppBackend,
    AppInstallation,
    AppVersion,
    BackendState,
    DeveloperKey,
    InstallationStatus,
)
from apps.studio_apps.services.app_news import AppNews
from apps.studio_apps.services.dev_connection import DevConnection
from apps.studio_apps.services.developer_workspaces import DeveloperWorkspaces

__all__ = ['AppDevInstalls']

logger = logging.getLogger(__name__)


class AppDevInstalls:
    """One per developer, workspace and app id, next to any uploaded version of the app, which it never touches. It is
    granted everything it asks for, as only someone who manages the workspace's apps runs one. An admin's suspension
    outlasts reconnects: only Resume lifts it. Its one version is the manifest the CLI last sent, changed in place.
    While the CLI is connected its backend runs, with the connection's channel as its endpoint; when the CLI goes the
    install stays, not running, until removed or unused for `UNUSED`."""

    UNUSED: ClassVar[timedelta] = timedelta(days=14)

    def connect(
        self, key: DeveloperKey, channel: str, raw: Any, files: list[str], skills: dict[str, str]
    ) -> DevConnection:
        user, organization = key.user, key.organization
        refusal = self._access_refusal(user, organization)
        if refusal:
            raise AppRefused(refusal)
        manifest = ManifestReader().read(raw, files)
        if key.session is not None and not ChatDevKeys.serves(key.session, manifest.id):
            raise AppRefused(self._chat_refusal(manifest.id))
        texts = BundleSkills().texts(
            manifest, Bundle(manifest=raw, files={path: skills.get(path, '').encode() for path in files})
        )
        own = App.own_of(manifest.id, organization.pk)
        with transaction.atomic():
            app, _ = App.objects.update_or_create(
                key=App.dev_key(manifest.id, organization.pk, user.pk),
                defaults={
                    'name': manifest.name,
                    'publisher': organization,
                    'developer': user,
                    'dev_chat': key.session,
                    # Its icon is the one Studio keeps for the app it is built from.
                    'logo_key': own.logo_key if own is not None else '',
                },
            )
            version = app.versions.first() or AppVersion(app=app, uploaded_by=user)
            version.version, version.manifest, version.skills = manifest.version, raw, texts
            version.files = {path: '' for path in files}
            version.save()
            installation = AppInstallation.objects.filter(organization=organization, app=app).first()
            installation = installation or AppInstallation(organization=organization, app=app, added_by=user)
            installation.version = version
            installation.granted = AppGrant.chosen(manifest, manifest.optional)
            if installation.status != InstallationStatus.SUSPENDED:
                installation.status, installation.removed_at = InstallationStatus.ACTIVE, None
            installation.save()
            backend = AppBackend.objects.filter(installation=installation).first() or AppBackend(
                installation=installation
            )
            replaced = backend.endpoint if backend.state == BackendState.RUNNING and backend.endpoint != channel else ''
            backend.version, backend.endpoint, backend.state = version, channel, BackendState.RUNNING
            backend.started_at, backend.message = timezone.now(), ''
            token = backend.new_token()
            backend.save()
            AppNews().apps_changed(installation)
        AppToolCatalog.forget(version.pk)
        return DevConnection(installation=installation, token=token, replaced=replaced)

    @staticmethod
    def _access_refusal(user, organization) -> str:
        """Why the person may not run `dev` in the workspace now, connecting or renewing; '' when they may."""
        if not user.is_active or not DeveloperWorkspaces(user).manages(organization):
            return f'You can no longer manage apps in {organization.name}. Sign in again with `login`.'
        return ''

    @staticmethod
    def _chat_refusal(app_id: str) -> str:
        return f'This chat no longer works on {app_id}.'

    @staticmethod
    def renewed(channel: str) -> str:
        """The connection is still there: its lease (`DevLease`) holds a while longer, unless its developer may no
        longer run `dev` in the workspace, or it is a chat's that may no longer serve its app; then why, and its install
        stops."""
        serving = AppBackend.objects.filter(endpoint=channel, state=BackendState.RUNNING)
        backend = serving.select_related(
            'installation__organization',
            'installation__app__developer',
            'installation__app__dev_chat',
            'installation__version',
        ).first()
        if backend is None:
            return ''
        installation = backend.installation
        chat, app_id = installation.app.dev_chat, installation.version.manifest.get('id', '')
        refusal = AppDevInstalls._access_refusal(installation.app.developer, installation.organization)
        if not refusal and chat is not None and not ChatDevKeys.serves(chat, app_id):
            refusal = AppDevInstalls._chat_refusal(app_id)
        if refusal:
            AppDevInstalls.disconnected(channel)
            return refusal
        serving.update(updated_at=timezone.now())
        return ''

    @staticmethod
    def source_for(version, viewer) -> App | None:
        """The workspace's own app a dev install is made from, for its developer when they may change its code: added
        to a chat, it runs there. None for anyone else."""
        from apps.studio_apps.sources.app_source_access import AppSourceAccess

        if viewer is None or viewer.pk != version.app.developer_id:
            return None
        source = App.own_of(version.manifest.get('id', ''), version.app.publisher_id)
        return source if source is not None and AppSourceAccess.refusal(viewer, source) is None else None

    @staticmethod
    def chat_deleted(session) -> None:
        """The chat's key revoked, and its connections closed once that is committed."""
        ChatDevKeys.revoke(session)
        transaction.on_commit(lambda: AppDevInstalls.end_chat(session), robust=True)

    @staticmethod
    def end_chat(session, app_id: str = '') -> None:
        """Closes the connections the chat's `dev` holds, for the app with this id or for all, as the chat stops
        working on it or is deleted. A connection from the person's computer, or another chat, that took over since
        is left alone: only one the chat made last is the chat's."""
        from apps.studio_apps.tunnel.dev_tunnel import DevTunnel

        apps = App.objects.filter(developer__isnull=False, dev_chat=session)
        if app_id:
            apps = apps.filter(key=App.dev_key(app_id, session.project.organization_id, session.user_id))
        detail = AppDevInstalls._chat_refusal(app_id) if app_id else 'This chat was deleted.'
        endpoints = list(
            AppBackend.objects.filter(installation__app__in=apps, state=BackendState.RUNNING).values_list(
                'endpoint', flat=True
            )
        )
        for endpoint in endpoints:
            # Stopped first, so a connection whose close notice never arrives is still not served, and its renewal
            # finds nothing to renew.
            AppDevInstalls.disconnected(endpoint)
        for endpoint in endpoints:
            try:
                DevTunnel().revoke(endpoint, detail)
            except Exception:
                logger.warning('app dev: could not tell %s to close', endpoint, exc_info=True)

    @staticmethod
    def disconnected(channel: str) -> None:
        """The CLI went; only the connection still serving the install stops it, not one another took over from."""
        serving = AppBackend.objects.filter(endpoint=channel, state=BackendState.RUNNING)
        installations = list(AppInstallation.objects.filter(backend__in=serving).select_related('app'))
        serving.update(state=BackendState.STOPPED, updated_at=timezone.now())
        for installation in installations:
            AppNews().apps_changed(installation)

    @staticmethod
    def screens_changed(installation_id: str) -> None:
        """Its CLI is back after a break: open tabs reload, as the screens may have changed meanwhile."""
        installation = AppInstallation.objects.select_related('app').filter(pk=installation_id).first()
        if installation is not None:
            AppNews().screens_changed(installation)

    @staticmethod
    def remove(key: DeveloperKey, app_id: str) -> bool:
        """Whether there was one: the developer's own dev install of the app, in the key's workspace."""
        app = App.objects.filter(
            key=App.dev_key(app_id, key.organization_id, key.user_id), developer_id=key.user_id
        ).first()
        if app is None:
            return False
        AppDevInstalls._delete(app)
        return True

    def sweep(self) -> int:
        """Removes those whose CLI has not been connected for `UNUSED`; how many. A connected one renews its backend
        every little while, so one marked running that has not renewed for that long lost its tunnel without a
        disconnect, and goes too."""
        cutoff = timezone.now() - self.UNUSED
        unused = App.objects.filter(developer__isnull=False).filter(
            Q(installations__backend__updated_at__lt=cutoff)
            | Q(installations__backend__isnull=True, updated_at__lt=cutoff)
        )
        deleted = 0
        for app in unused.distinct():
            self._delete(app)
            deleted += 1
        return deleted

    @staticmethod
    @transaction.atomic
    def _delete(app: App) -> None:
        """Its installation and what it kept, then the app and its version, which the installation protects."""
        AppInstallation.objects.filter(app=app).delete()
        app.delete()
