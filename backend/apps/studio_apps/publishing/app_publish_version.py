"""`AppPublishVersion` — the version an app built in Studio is published as: what its save says, what was published
last, and the one to suggest."""

from __future__ import annotations

import json
from dataclasses import dataclass

from apps.projects.services.codebase_file_service import CodebaseReadError
from apps.studio_apps.exceptions import AppRefused
from apps.studio_apps.manifests.manifest_reader import ManifestReader
from apps.studio_apps.models import App, AppSource
from apps.studio_apps.sources.app_source_files import AppSourceFiles

__all__ = ['AppPublishVersion']


@dataclass(frozen=True)
class AppPublishVersion:
    #: What the latest save's manifest.json says; '' when it says nothing Studio can read.
    saved: str
    #: The newest version published; '' for none yet.
    published: str

    @classmethod
    def of(cls, app: App, source: AppSource | None) -> AppPublishVersion:
        """With `source`, the app's latest save, or None for none."""
        return cls(saved=cls._saved(app, source) if source else '', published=cls.published_of(app))

    @classmethod
    def published_of(cls, app: App) -> str:
        """The newest version published; '' for none yet."""
        return max(app.versions.values_list('version', flat=True), key=lambda v: cls._key(v) or (0, 0, 0), default='')

    @property
    def suggested(self) -> str:
        """The saved one when it is past the published one, else the patch after the published one."""
        if self._is_new(self.saved):
            return self.saved
        major, minor, patch = self._key(self.published) or (0, 0, 0)
        return f'{major}.{minor}.{patch + 1}'

    def check(self, version: str) -> None:
        """Refused unless three numbers past the published one."""
        if self._key(version) is None:
            raise AppRefused('A version is three numbers, such as "1.4.0".')
        if not self._is_new(version):
            raise AppRefused(f'{version} is not newer than {self.published}, the version published last.')

    def _is_new(self, version: str) -> bool:
        key = self._key(version)
        return key is not None and key > (self._key(self.published) or (0, 0, 0))

    @staticmethod
    def _key(version: str) -> tuple[int, ...] | None:
        """The version's three numbers, or None when it isn't three numbers."""
        return tuple(int(part) for part in version.split('.')) if ManifestReader.VERSION.match(version) else None

    @staticmethod
    def _saved(app: App, source: AppSource) -> str:
        try:
            said = json.loads(AppSourceFiles(app, source=source).file('manifest.json').content)
        except (CodebaseReadError, ValueError):
            return ''
        version = said.get('version') if isinstance(said, dict) else None
        return version if isinstance(version, str) else ''
