"""`OpenedBundle` — an uploaded bundle, read and its manifest checked."""

from __future__ import annotations

from dataclasses import dataclass

from apps.studio_apps.bundles.bundle import Bundle
from apps.studio_apps.manifests.manifest import Manifest

__all__ = ['OpenedBundle']


@dataclass(frozen=True)
class OpenedBundle:
    bundle: Bundle
    manifest: Manifest
    #: Its skills' Markdown, by name.
    skills: dict[str, str]
