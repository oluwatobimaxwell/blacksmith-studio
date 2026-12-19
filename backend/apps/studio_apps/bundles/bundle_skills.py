"""`BundleSkills` — the skills an app teaches the agent, read from its bundle to keep with the version."""

from __future__ import annotations

from typing import ClassVar

from apps.studio_apps.bundles.bundle import Bundle
from apps.studio_apps.exceptions import AppRefused
from apps.studio_apps.manifests.manifest import Manifest

__all__ = ['BundleSkills']


class BundleSkills:
    LARGEST: ClassVar[int] = 32 * 1024

    def texts(self, manifest: Manifest, bundle: Bundle) -> dict[str, str]:
        """Each skill's Markdown, by its name."""
        return {skill.name: self._text(skill.file, bundle.files[skill.file]) for skill in manifest.skills}

    def _text(self, file: str, content: bytes) -> str:
        if len(content) > self.LARGEST:
            raise AppRefused(f'"{file}" is over {self.LARGEST // 1024} KB: a skill must be shorter.')
        try:
            return content.decode('utf-8')
        except UnicodeDecodeError as exc:
            raise AppRefused(f'"{file}" is not UTF-8 text.') from exc
