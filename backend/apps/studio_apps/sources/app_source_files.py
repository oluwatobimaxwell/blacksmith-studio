"""`AppSourceFiles` — an app's latest save, read a folder or a file at a time for the Code tab of a chat working on it.

Every turn of a chat on the app ends with a save, so the latest save is the app's code as the chat left it, whether its
sandbox is up or asleep, and the server reads it without reaching a sandbox."""

from __future__ import annotations

import io
import zipfile

from django.core.cache import cache

from apps.github.services.project_branch_files import ProjectBranchFiles
from apps.projects.services.codebase_file_service import CodebaseFileService, CodebaseReadError, DirListing, FileContent
from apps.sandboxes.services.sandbox_code import LARGEST
from apps.studio_apps.models import App, AppSource
from apps.studio_apps.sources.app_source_history import AppSourceHistory
from apps.uploads.services.bucket import Bucket

__all__ = ['AppSourceFiles']

#: A save never changes once made, so its files are kept read for as long as it is likely opened again.
KEPT_FOR = 60 * 60


class AppSourceFiles:
    def __init__(self, app: App, *, bucket: Bucket | None = None, source: AppSource | None = None) -> None:
        """Of `source`, when the caller has the latest save already; else of the latest."""
        self._source = source or AppSourceHistory.latest(app)
        self._bucket = bucket or Bucket()

    def entries(self, path: str) -> DirListing:
        return CodebaseFileService.listing_of(self._sizes().items(), ProjectBranchFiles.parts(path))

    def file(self, path: str) -> FileContent:
        path = '/'.join(ProjectBranchFiles.parts(path))
        sizes = self._sizes()
        if path not in sizes:
            raise CodebaseReadError('not_found', 'There is nothing at that path.')
        CodebaseFileService.require_shown_size(sizes[path], path)
        if sizes[path] > LARGEST:
            raise CodebaseReadError('too_large', 'This file is too big to show here. Download the app to open it.')
        data = cache.get(self._key(path))
        if data is None:
            # Let go from the cache before the save was: read it again.
            data = self._unpacked().get(path, b'')
        return CodebaseFileService.content(path, data)

    def _sizes(self) -> dict[str, int]:
        """Every file's size: none before the app's first save. Kept apart from the files, so a folder reads only this."""
        if self._source is None:
            return {}
        sizes = cache.get(self._key())
        if sizes is None:
            self._unpacked()
            sizes = cache.get(self._key()) or {}
        return sizes

    def _unpacked(self) -> dict[str, bytes]:
        """The save read from the bucket: its sizes kept, and each file small enough to show kept under its own key."""
        sizes, kept = {}, {}
        with zipfile.ZipFile(io.BytesIO(self._bucket.read_bytes(self._source.key))) as zipped:
            for info in zipped.infolist():
                if info.is_dir():
                    continue
                sizes[info.filename] = info.file_size
                if info.file_size <= LARGEST:
                    kept[info.filename] = zipped.read(info)
        cache.set_many({self._key(): sizes, **{self._key(path): data for path, data in kept.items()}}, KEPT_FOR)
        return kept

    def _key(self, path: str = '') -> str:
        return f'studio_apps:source:{self._source.pk}' + (f':{path}' if path else '')
