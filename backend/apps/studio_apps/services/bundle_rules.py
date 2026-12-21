"""`BundleRules` — what makes a bundle one this workspace may add, checked alike before review and on adding."""

from __future__ import annotations

from typing import TYPE_CHECKING

from apps.studio_apps.exceptions import AppRefused
from apps.studio_apps.manifests.manifest import Manifest
from apps.studio_apps.models import App, AppInstallation, AppVersion, InstallationStatus

if TYPE_CHECKING:
    from apps.organizations.models import Organization

__all__ = ['BundleRules']


class BundleRules:
    """Until the Marketplace, an app's id is its uploader's alone, and each version is uploaded once; a version a
    removed app had may come again, bringing it back."""

    @staticmethod
    def own_app(manifest: Manifest, organization: Organization) -> App | None:
        """The workspace's app with this id, or none when the id is new."""
        app = App.objects.filter(key=manifest.id).first()
        if app is not None and (app.is_built_in or app.publisher_id != organization.pk):
            raise AppRefused(f'The id {manifest.id} belongs to another app. Give yours an id of its own.')
        return app

    @staticmethod
    def check_built(manifest: Manifest, app: App, version: str) -> None:
        """A bundle built in Studio is of the app it was built for, at the version asked, before anything is written."""
        if manifest.id != app.key or manifest.version != version:
            raise AppRefused(
                f"The built app's manifest.json gives {manifest.id} {manifest.version}, not {app.key} {version}. "
                'Put its id back and publish again.'
            )

    @staticmethod
    def uploaded(app: App | None, manifest: Manifest) -> AppVersion | None:
        """The version already uploaded with this number, which a removed app may bring back."""
        return app.versions.filter(version=manifest.version).first() if app else None

    @staticmethod
    def check_version(uploaded: AppVersion | None, installation: AppInstallation | None, manifest: Manifest) -> None:
        """An uploaded version is refused again while its app is still here."""
        if uploaded and installation and installation.status != InstallationStatus.REMOVED:
            raise AppRefused(f'{manifest.name} {manifest.version} is already uploaded. Give this one a new version.')
