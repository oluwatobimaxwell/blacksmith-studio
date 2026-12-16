"""`InstanceValues`: the one reader of a value the setup wizard can save.

The environment wins, so an instance can be set entirely by environment;
then what the wizard saved; then the code's default (the Django setting of
the same name). The saved row is kept in the shared cache, and for a few
seconds in the process, and cleared on save and again when the save
commits, so every process picks a change up without a restart.
"""

from __future__ import annotations

import asyncio
import time
from concurrent.futures import ThreadPoolExecutor

from django.conf import settings
from django.core.cache import cache
from django.db import DatabaseError, connections

from utils.secret_box import SecretBox, SecretBoxError

from utils.instance.setting_source import SettingSource
from utils.instance.settings_registry import INSTANCE_SETTINGS

#: How long the shared cache keeps the row; a save clears it at once.
CACHE_SECONDS = 300
#: How long a process keeps its own copy before asking the shared cache again.
PROCESS_SECONDS = 5

EMPTY_ROW = {'values': {}, 'sealed': {}}


class InstanceValues:
    _held: tuple[float, dict] | None = None
    _opened: dict[str, str] = {}

    @classmethod
    def get(cls, name: str) -> str:
        return cls.read(name)[0]

    @classmethod
    def address(cls, name: str) -> str:
        """A site address, without its trailing slash."""
        return cls.get(name).rstrip('/')

    @classmethod
    def source(cls, name: str) -> SettingSource:
        return cls.read(name)[1]

    @classmethod
    def get_many(cls, names) -> dict[str, str]:
        """Several values, with one read of the saved row."""
        row = cls._row()
        return {name: cls.read(name, row=row)[0] for name in names}

    @classmethod
    def read(cls, name: str, *, row: dict | None = None) -> tuple[str, SettingSource]:
        setting = INSTANCE_SETTINGS[name]
        # As Django read it from the environment (trimmed, unescaped), or the code's default.
        configured = str(getattr(settings, name, '') or '').strip()
        if name in settings.SERVER_SET_NAMES:
            return configured, SettingSource.SERVER
        saved = cls._saved(setting.name, secret=setting.secret, row=row or cls._row())
        if saved:
            return saved, SettingSource.SAVED
        return configured, SettingSource.DEFAULT

    @classmethod
    def save(cls, values: dict[str, str]) -> None:
        """Saves the values given, by name; an empty one is cleared."""
        from apps.instance.models import InstanceSettings

        row = InstanceSettings.load()
        box = SecretBox.default()
        for name, value in values.items():
            setting = INSTANCE_SETTINGS[name]
            store = row.sealed if setting.secret else row.values
            value = (value or '').strip()
            if value:
                store[name] = box.seal(value) if setting.secret else value
            else:
                store.pop(name, None)
        row.save()

    @classmethod
    def _saved(cls, name: str, *, secret: bool, row: dict) -> str:
        if not secret:
            return row['values'].get(name, '')
        sealed = row['sealed'].get(name, '')
        if not sealed:
            return ''
        if sealed not in cls._opened:
            try:
                cls._opened[sealed] = SecretBox.default().open(sealed)
            except SecretBoxError:
                return ''
        return cls._opened[sealed]

    @classmethod
    def forget(cls) -> None:
        """Drops the cached row everywhere, once a save has committed."""
        from apps.instance.models import InstanceSettings

        cls._held = None
        cache.delete(InstanceSettings.CACHE_KEY)

    @classmethod
    def _row(cls) -> dict:
        try:
            if cls._held and cls._held[0] > time.monotonic():
                return cls._held[1]
            row = cls._from_cache()
        except DatabaseError:
            # Before the first migration (startup checks, a fresh install) nothing is saved yet.
            return EMPTY_ROW
        cls._held = (time.monotonic() + PROCESS_SECONDS, row)
        return row

    @classmethod
    def _from_cache(cls) -> dict:
        from apps.instance.models import InstanceSettings

        row = cache.get(InstanceSettings.CACHE_KEY)
        if row is None:
            row = cls._from_database()
            cache.set(InstanceSettings.CACHE_KEY, row, CACHE_SECONDS)
        return row

    @classmethod
    def _from_database(cls) -> dict:
        try:
            asyncio.get_running_loop()
        except RuntimeError:
            return cls._query()
        # An async caller (a websocket consumer) may not use the database on its own thread.
        with ThreadPoolExecutor(max_workers=1) as pool:
            return pool.submit(cls._query_and_close).result()

    @classmethod
    def _query_and_close(cls) -> dict:
        try:
            return cls._query()
        finally:
            connections.close_all()

    @staticmethod
    def _query() -> dict:
        from apps.instance.models import InstanceSettings

        return InstanceSettings.objects.filter(singleton=True).values('values', 'sealed').first() or EMPTY_ROW
