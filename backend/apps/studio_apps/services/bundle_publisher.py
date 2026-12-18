"""`BundlePublisher` — taking an uploaded bundle into a workspace: a new version of its own app, installed there."""

from __future__ import annotations

import hashlib
from typing import TYPE_CHECKING, Any

from django.core.files.base import ContentFile
from django.core.files.storage import default_storage
from django.db import transaction

from apps.studio_apps.bundles import Bundle, BundleReader
from apps.studio_apps.exceptions import AppRefused
from apps.studio_apps.manifests import Manifest, ManifestReader
from apps.studio_apps.models import App, AppInstallation, AppVersion, InstallationStatus
from apps.studio_apps.services.app_hosting import AppHosting
from apps.uploads.enums import UploadPurpose
from apps.uploads.exceptions import UploadRefused
from apps.uploads.services.upload_attach import UploadAttach

if TYPE_CHECKING:
    from apps.organizations.models import Organization

__all__ = ['BundlePublisher']


class BundlePublisher:
    """Until the Marketplace, a workspace uploads an app into itself alone, and it runs there not reviewed. Uploading a
    new version moves the workspace onto it, and installs the app again if it was removed; a suspended app stays
    suspended. Uploading a version it had again brings a removed app back on that version.

    All of it is one transaction: a refused bundle is not attached, so the uploads sweep deletes it."""

    def publish(self, *, user: Any, organization: Organization, upload_id: str) -> AppInstallation:
        refusal = AppHosting.refusal()
        if refusal:
            raise AppRefused(refusal)
        with transaction.atomic():
            try:
                [upload] = UploadAttach().take(
                    user=user, purpose=UploadPurpose.APP_BUNDLE, owner_id=str(organization.pk), upload_ids=[upload_id]
                )
            except UploadRefused as exc:
                raise AppRefused(exc.said) from exc
            with default_storage.open(upload.key, 'rb') as stored:
                bundle = BundleReader().read(stored.read())
            manifest = ManifestReader().read(bundle.manifest, bundle.files)
            app = self._app(manifest, organization)
            installation = AppInstallation.objects.filter(organization=organization, app=app).first()
            version = app.versions.filter(version=manifest.version).first()
            if version is None:
                version = self._new_version(app, manifest, bundle, upload.key, user)
            elif installation is not None and installation.status != InstallationStatus.REMOVED:
                raise AppRefused(
                    f'{manifest.name} {manifest.version} is already uploaded. Give this one a new version.'
                )
            return self._install(installation, organization, app, version, user)

    @staticmethod
    def _app(manifest: Manifest, organization: Organization) -> App:
        app = App.objects.filter(key=manifest.id).first()
        if app is None:
            return App.objects.create(key=manifest.id, name=manifest.name, publisher=organization)
        if app.is_built_in or app.publisher_id != organization.pk:
            raise AppRefused(f'The id {manifest.id} belongs to another app. Give yours an id of its own.')
        app.name = manifest.name
        app.save(update_fields=['name', 'updated_at'])
        return app

    @staticmethod
    def _new_version(app: App, manifest: Manifest, bundle: Bundle, bundle_key: str, user: Any) -> AppVersion:
        """A version's files are written where its screens are served from, over anything a failed or older upload
        left there."""
        version = AppVersion.objects.create(
            app=app,
            version=manifest.version,
            manifest=bundle.manifest,
            files={path: hashlib.sha256(content).hexdigest() for path, content in bundle.files.items()},
            bundle_key=bundle_key,
            size=sum(len(content) for content in bundle.files.values()),
            uploaded_by=user,
        )
        for path, content in bundle.files.items():
            if path.startswith('ui/'):
                key = version.stored_key(path)
                default_storage.delete(key)
                default_storage.save(key, ContentFile(content))
        return version

    @staticmethod
    def _install(
        installation: AppInstallation | None, organization: Organization, app: App, version: AppVersion, user: Any
    ) -> AppInstallation:
        if installation is None:
            return AppInstallation.objects.create(organization=organization, app=app, version=version, added_by=user)
        installation.version = version
        if installation.status == InstallationStatus.REMOVED:
            installation.status = InstallationStatus.ACTIVE
            installation.removed_at = None
        installation.save(update_fields=['version', 'status', 'removed_at', 'updated_at'])
        return installation
