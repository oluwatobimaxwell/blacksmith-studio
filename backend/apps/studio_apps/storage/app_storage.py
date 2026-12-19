"""`AppStorage` — the keys an installation's backend keeps in Studio."""

from __future__ import annotations

import json
from typing import Any

from django.db import transaction

from apps.studio_apps.exceptions import AppRefused
from apps.studio_apps.models import AppInstallation, AppStorageEntry
from apps.studio_apps.storage.app_data_limits import AppDataLimits

__all__ = ['AppStorage']


class AppStorage:
    def __init__(self, installation: AppInstallation) -> None:
        self._installation = installation

    def entries(self, prefix: str = ''):
        return AppStorageEntry.objects.filter(installation=self._installation, key__startswith=prefix)

    @transaction.atomic
    def put(self, key: str, value: Any) -> AppStorageEntry:
        """Sets the key, refused when the value or the installation's room is too small for it."""
        self._check_key(key)
        size = len(json.dumps(value, separators=(',', ':')).encode())
        if size > AppDataLimits.VALUE_BYTES:
            raise AppRefused(f'A value may be at most {AppDataLimits.VALUE_BYTES // 1024} KB as JSON.')
        AppDataLimits.make_room(
            self._installation,
            self.entries().exclude(key=key),
            size,
            AppDataLimits.storage_bytes(),
            full="This app's storage is full: delete some keys first.",
        )
        entry, _ = AppStorageEntry.objects.update_or_create(
            installation=self._installation, key=key, defaults={'value': value, 'size': size}
        )
        return entry

    def delete(self, key: str) -> bool:
        """Whether there was one to delete."""
        deleted, _ = self.entries().filter(key=key).delete()
        return bool(deleted)

    @staticmethod
    def _check_key(key: str) -> None:
        if not key or len(key) > AppStorageEntry.KEY_LENGTH or not key.isprintable():
            raise AppRefused(f'A key must be printable text of 1 to {AppStorageEntry.KEY_LENGTH} characters.')
