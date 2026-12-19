"""`BundleReview` — what an admin sees of a bundle before adding it: the app as its manifest describes it, and how
it stands in the workspace now."""

from __future__ import annotations

from dataclasses import dataclass

from apps.studio_apps.manifests.manifest import Manifest
from apps.studio_apps.models.app_installation import AppInstallation

__all__ = ['BundleReview']


@dataclass(frozen=True)
class BundleReview:
    manifest: Manifest
    #: The app as the workspace has it, when this is a new version of it.
    installed: AppInstallation | None

    @property
    def granted(self) -> frozenset[str]:
        return frozenset(self.installed.granted) if self.installed else frozenset()

    def is_new(self, scope: str) -> bool:
        """Asked for now and not granted before, on an update; nothing is new on a first install."""
        return self.installed is not None and scope not in self.granted
