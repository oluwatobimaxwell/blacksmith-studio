"""`BundleReviewer` — what adding a bundle would do, shown before anything is added."""

from __future__ import annotations

from typing import TYPE_CHECKING, Any

from apps.studio_apps.bundles import BundleReview
from apps.studio_apps.models import AppInstallation, InstallationStatus
from apps.studio_apps.services.bundle_opener import BundleOpener
from apps.studio_apps.services.bundle_rules import BundleRules

if TYPE_CHECKING:
    from apps.organizations.models import Organization

__all__ = ['BundleReviewer']


class BundleReviewer:
    def review(self, *, user: Any, organization: Organization, upload_id: str) -> BundleReview:
        opener = BundleOpener()
        manifest = opener.manifest(opener.check(user=user, organization=organization, upload_id=upload_id))
        app = BundleRules.own_app(manifest, organization)
        installed = (
            AppInstallation.objects.filter(organization=organization, app=app)
            .select_related('version')
            .prefetch_related('project_links')
            .first()
            if app
            else None
        )
        BundleRules.check_version(BundleRules.uploaded(app, manifest), installed, manifest)
        # A removed app comes back as a new one would, on a fresh review of what it asks for.
        on = installed if installed and installed.status != InstallationStatus.REMOVED else None
        return BundleReview(manifest=manifest, installed=on)
