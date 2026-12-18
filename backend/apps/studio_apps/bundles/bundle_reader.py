"""`BundleReader` — unpacking an uploaded `.zip` bundle, refusing anything that could reach outside it."""

from __future__ import annotations

import io
import json
import stat
import zipfile
import zlib
from typing import ClassVar

from apps.studio_apps.bundles.bundle import Bundle
from apps.studio_apps.bundles.bundle_outline import BundleOutline
from apps.studio_apps.exceptions import AppRefused

__all__ = ['BundleReader']

MB = 1024 * 1024


class BundleReader:
    MAX_FILES: ClassVar[int] = 2000
    MAX_UNPACKED: ClassVar[int] = 100 * MB
    #: What reading a broken or locked entry raises.
    UNPACK_ERRORS: ClassVar[tuple[type[Exception], ...]] = (
        zipfile.BadZipFile,
        RuntimeError,
        NotImplementedError,
        zlib.error,
        EOFError,
    )

    def read(self, data: bytes) -> Bundle:
        """Every file, unpacked."""
        archive, entries = self._open(data)
        try:
            files = {path: archive.read(entry) for path, entry in entries.items()}
        except self.UNPACK_ERRORS as exc:
            raise AppRefused(
                "One of the bundle's files could not be unpacked. Zip it again without a password, with ordinary "
                'compression.'
            ) from exc
        return Bundle(manifest=self._manifest(files.pop('manifest.json')), files=files)

    def outline(self, data: bytes) -> BundleOutline:
        """The manifest and the other files' names, unpacking nothing else: enough to review it."""
        archive, entries = self._open(data)
        try:
            raw = archive.read(entries.pop('manifest.json'))
        except self.UNPACK_ERRORS as exc:
            raise AppRefused('manifest.json could not be unpacked. Zip it again without a password.') from exc
        return BundleOutline(manifest=self._manifest(raw), paths=frozenset(entries))

    def _open(self, data: bytes) -> tuple[zipfile.ZipFile, dict[str, zipfile.ZipInfo]]:
        """The archive and its files by their checked paths, refused when it is too big or has no manifest."""
        try:
            archive = zipfile.ZipFile(io.BytesIO(data))
        except zipfile.BadZipFile as exc:
            raise AppRefused('The bundle is not a .zip file.') from exc
        entries = [entry for entry in archive.infolist() if not entry.is_dir()]
        if len(entries) > self.MAX_FILES:
            raise AppRefused(f'The bundle has more than {self.MAX_FILES} files.')
        if sum(entry.file_size for entry in entries) > self.MAX_UNPACKED:
            raise AppRefused(f'The bundle is larger than {self.MAX_UNPACKED // MB} MB unpacked.')
        paths = {self._path(entry): entry for entry in entries}
        if 'manifest.json' not in paths:
            raise AppRefused('The bundle has no manifest.json at its top.')
        return archive, paths

    @staticmethod
    def _manifest(raw: bytes) -> object:
        try:
            return json.loads(raw)
        except ValueError as exc:
            raise AppRefused('manifest.json is not valid JSON.') from exc

    @staticmethod
    def _path(entry: zipfile.ZipInfo) -> str:
        name = entry.filename
        parts = name.split('/')
        if name.startswith('/') or '\\' in name or any(part in ('', '.', '..') for part in parts):
            raise AppRefused(f'The bundle has a file named {name}, which points outside it.')
        if stat.S_ISLNK(entry.external_attr >> 16):
            raise AppRefused(f'The bundle has a link, {name}. Put the file itself in.')
        return name
