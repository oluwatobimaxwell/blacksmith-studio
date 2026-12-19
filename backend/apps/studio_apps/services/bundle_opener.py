"""`BundleOpener` — finding an uploaded bundle and reading it, its manifest checked."""

from __future__ import annotations

from collections.abc import Callable
from typing import TYPE_CHECKING, Any

from django.core.files.storage import default_storage

from apps.studio_apps.bundles import BundleReader, BundleSkills, OpenedBundle
from apps.studio_apps.exceptions import AppRefused
from apps.studio_apps.manifests import Manifest, ManifestReader
from apps.studio_apps.services.app_hosting import AppHosting
from apps.uploads.enums import UploadPurpose
from apps.uploads.exceptions import UploadRefused
from apps.uploads.services.upload_attach import UploadAttach

if TYPE_CHECKING:
    from apps.organizations.models import Organization
    from apps.uploads.models import Upload

__all__ = ['BundleOpener']


class BundleOpener:
    """Checked, the upload stays unattached, so one never added is swept away; taken, it is attached, inside the
    caller's transaction."""

    def check(self, *, user: Any, organization: Organization, upload_id: str) -> Upload:
        refusal = AppHosting.refusal()
        if refusal:
            raise AppRefused(refusal)
        return self._found(UploadAttach().check, user, organization, upload_id)

    def take(self, *, user: Any, organization: Organization, upload_id: str) -> Upload:
        return self._found(UploadAttach().take, user, organization, upload_id)

    @staticmethod
    def _found(found: Callable[..., list[Upload]], user: Any, organization: Organization, upload_id: str) -> Upload:
        try:
            [upload] = found(
                user=user, purpose=UploadPurpose.APP_BUNDLE, owner_id=str(organization.pk), upload_ids=[upload_id]
            )
        except UploadRefused as exc:
            raise AppRefused(exc.said) from exc
        return upload

    def open(self, upload: Upload) -> OpenedBundle:
        """Every file unpacked, to add it."""
        bundle = BundleReader().read(self._bytes(upload))
        manifest = ManifestReader().read(bundle.manifest, bundle.files)
        return OpenedBundle(bundle=bundle, manifest=manifest, skills=BundleSkills().texts(manifest, bundle))

    def manifest(self, upload: Upload) -> Manifest:
        """Only its manifest, checked against its files' names, to review it."""
        outline = BundleReader().outline(self._bytes(upload))
        return ManifestReader().read(outline.manifest, outline.paths)

    @staticmethod
    def _bytes(upload: Upload) -> bytes:
        with default_storage.open(upload.key, 'rb') as stored:
            return stored.read()
