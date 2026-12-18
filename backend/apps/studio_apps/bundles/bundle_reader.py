"""`BundleReader` — unpacking an uploaded `.zip` bundle, refusing anything that could reach outside it."""

from __future__ import annotations

import io
import json
import stat
import zipfile
import zlib
from typing import ClassVar

from apps.studio_apps.bundles.bundle import Bundle
from apps.studio_apps.exceptions import AppRefused

__all__ = ['BundleReader']

MB = 1024 * 1024


class BundleReader:
    MAX_FILES: ClassVar[int] = 2000
    MAX_UNPACKED: ClassVar[int] = 100 * MB

    def read(self, data: bytes) -> Bundle:
        try:
            archive = zipfile.ZipFile(io.BytesIO(data))
        except zipfile.BadZipFile as exc:
            raise AppRefused('The bundle is not a .zip file.') from exc
        entries = [entry for entry in archive.infolist() if not entry.is_dir()]
        if len(entries) > self.MAX_FILES:
            raise AppRefused(f'The bundle has more than {self.MAX_FILES} files.')
        if sum(entry.file_size for entry in entries) > self.MAX_UNPACKED:
            raise AppRefused(f'The bundle is larger than {self.MAX_UNPACKED // MB} MB unpacked.')
        try:
            files = {self._path(entry): archive.read(entry) for entry in entries}
        except (zipfile.BadZipFile, RuntimeError, NotImplementedError, zlib.error, EOFError) as exc:
            raise AppRefused(
                "One of the bundle's files could not be unpacked. Zip it again without a password, with ordinary "
                'compression.'
            ) from exc
        if 'manifest.json' not in files:
            raise AppRefused('The bundle has no manifest.json at its top.')
        try:
            manifest = json.loads(files.pop('manifest.json'))
        except ValueError as exc:
            raise AppRefused('manifest.json is not valid JSON.') from exc
        return Bundle(manifest=manifest, files=files)

    @staticmethod
    def _path(entry: zipfile.ZipInfo) -> str:
        name = entry.filename
        parts = name.split('/')
        if name.startswith('/') or '\\' in name or any(part in ('', '.', '..') for part in parts):
            raise AppRefused(f'The bundle has a file named {name}, which points outside it.')
        if stat.S_ISLNK(entry.external_attr >> 16):
            raise AppRefused(f'The bundle has a link, {name}. Put the file itself in.')
        return name
