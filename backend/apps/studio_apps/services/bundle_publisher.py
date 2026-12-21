"""`BundlePublisher` — taking an uploaded bundle into a workspace: a new version of its own app, installed there with
the grant and projects the admin chose."""

from __future__ import annotations

import hashlib
from collections.abc import Iterable
from typing import TYPE_CHECKING, Any
from uuid import UUID

from django.core.files.base import ContentFile
from django.core.files.storage import default_storage
from django.db import transaction

from apps.studio_apps.bundles import Bundle, OpenedBundle, ServerCallCheck
from apps.studio_apps.bundles.bundle_review import BundleReview
from apps.studio_apps.grants import AppGrant
from apps.studio_apps.manifests import Manifest
from apps.studio_apps.models import App, AppInstallation, AppVersion, InstallationStatus
from apps.studio_apps.services.app_backend_runner import AppBackendRunner
from apps.studio_apps.services.app_installation_service import AppInstallationService
from apps.studio_apps.services.app_lifecycle import AppLifecycle
from apps.studio_apps.services.bundle_opener import BundleOpener
from apps.studio_apps.services.bundle_rules import BundleRules
from apps.studio_apps.services.installation_snapshot import InstallationSnapshot

if TYPE_CHECKING:
    from apps.organizations.models import Organization

__all__ = ['BundlePublisher']


class BundlePublisher:
    """Until the Marketplace, a workspace uploads an app into itself alone, and it runs there not reviewed. Uploading a
    new version moves the workspace onto it, and installs the app again if it was removed; a suspended app stays
    suspended. Uploading a version it had again brings a removed app back on that version. Adding is approving: the
    grant becomes what the manifest requires and the optional scopes chosen. With no projects chosen, a new app is on
    for all of them and an updated one keeps its own.

    The bundle is read once, and a new version's screens are written before the records, outside the transaction,
    where nothing serves them until its version is saved; the records are one transaction, so a refused bundle is
    not attached and the uploads sweep deletes it."""

    def publish(
        self,
        *,
        user: Any,
        organization: Organization,
        upload_id: str,
        optional: Iterable[str] | None = (),
        project_selection: str | None = None,
        projects: Iterable[UUID] = (),
        built_for: tuple[App, str] | None = None,
    ) -> AppInstallation:
        """`built_for`, for a bundle built in Studio, is the app and version it was built as: refused unless its
        manifest says so. `optional` None keeps the optional permissions the app has here that the new manifest
        still asks for."""
        opener = BundleOpener()
        upload = opener.check(user=user, organization=organization, upload_id=upload_id)
        opened = opener.open(upload)
        manifest = opened.manifest
        if built_for is not None:
            BundleRules.check_built(manifest, *built_for)
        known = BundleRules.own_app(manifest, organization)
        uploaded = BundleRules.uploaded(known, manifest)
        if uploaded is None:
            self._write_screens(App.label_for(manifest.id), manifest.version, opened.bundle)
        with transaction.atomic():
            opener.take(user=user, organization=organization, upload_id=upload_id)
            app = self._app(manifest, organization, known)
            installation = AppInstallation.objects.filter(organization=organization, app=app).first()
            BundleRules.check_version(uploaded, installation, manifest)
            kept = BundleReview(manifest, installation).granted & manifest.optional
            granted = AppGrant.chosen(manifest, kept if optional is None else optional)
            before = InstallationSnapshot.of(installation)
            version = uploaded or self._new_version(app, opened, upload.key, user)
            installed = self._install(installation, organization, app, version, granted, user)
            if project_selection is not None:
                AppInstallationService().set_projects(installed, project_selection, projects)
            AppLifecycle().published(installed, user, before)
            AppBackendRunner.schedule(installed)
            return installed

    @staticmethod
    def _app(manifest: Manifest, organization: Organization, app: App | None) -> App:
        if app is None:
            return App.objects.create(key=manifest.id, name=manifest.name, publisher=organization)
        app.name = manifest.name
        app.save(update_fields=['name', 'updated_at'])
        return app

    @staticmethod
    def _write_screens(origin_label: str, version: str, bundle: Bundle) -> None:
        """Where its screens are served from, over anything a failed upload of the same version left there."""
        for path, content in bundle.files.items():
            if path.startswith('ui/'):
                key = AppVersion.key_for(origin_label, version, path)
                default_storage.delete(key)
                default_storage.save(key, ContentFile(content))

    @staticmethod
    def _new_version(app: App, opened: OpenedBundle, bundle_key: str, user: Any) -> AppVersion:
        bundle = opened.bundle
        return AppVersion.objects.create(
            app=app,
            version=opened.manifest.version,
            manifest=bundle.manifest,
            files={path: hashlib.sha256(content).hexdigest() for path, content in bundle.files.items()},
            skills=opened.skills,
            bundle_key=bundle_key,
            size=sum(len(content) for content in bundle.files.values()),
            checks_calls=ServerCallCheck.checks_calls(bundle, opened.manifest),
            uploaded_by=user,
        )

    @staticmethod
    def _install(
        installation: AppInstallation | None,
        organization: Organization,
        app: App,
        version: AppVersion,
        granted: list[str],
        user: Any,
    ) -> AppInstallation:
        if installation is None:
            return AppInstallation.objects.create(
                organization=organization, app=app, version=version, granted=granted, added_by=user
            )
        installation.version = version
        installation.granted = granted
        if installation.status == InstallationStatus.REMOVED:
            installation.status = InstallationStatus.ACTIVE
            installation.removed_at = None
        installation.save(update_fields=['version', 'granted', 'status', 'removed_at', 'updated_at'])
        return installation
