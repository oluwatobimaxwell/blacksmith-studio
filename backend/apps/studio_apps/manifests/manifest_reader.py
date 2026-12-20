"""`ManifestReader` — checking an outside app's manifest, saying what to fix in the developer's words."""

from __future__ import annotations

import re
from collections.abc import Collection
from typing import Any, ClassVar

from apps.studio_apps.exceptions import AppRefused
from apps.studio_apps.manifests.bundle_screen import BundleScreen
from apps.studio_apps.manifests.chats_reader import ChatsReader
from apps.studio_apps.manifests.events_reader import EventsReader
from apps.studio_apps.manifests.items_reader import ItemsReader
from apps.studio_apps.manifests.manifest import Manifest
from apps.studio_apps.manifests.permissions_reader import PermissionsReader
from apps.studio_apps.manifests.profile_reader import ProfileReader
from apps.studio_apps.manifests.server_reader import ServerReader

__all__ = ['ManifestReader']


class ManifestReader:
    #: The dated Studio APIs an app may be built for (`studioApi`).
    STUDIO_APIS: ClassVar[tuple[str, ...]] = ('2026-12',)
    SECTIONS: ClassVar[tuple[str, ...]] = ('Work', 'Check', 'Ship')
    SHOWS_IN: ClassVar[tuple[str, ...]] = ('chat', 'session', 'task')
    ID: ClassVar[re.Pattern[str]] = re.compile(r'^[a-z0-9][a-z0-9-]{1,38}\.[a-z0-9][a-z0-9-]{1,48}$')
    #: The longest an app's name may be.
    NAME_LONGEST: ClassVar[int] = 60
    #: The longest the workspace's part and the app's part of an id may be, as `ID` takes them.
    ID_WORKSPACE_LONGEST: ClassVar[int] = 39
    ID_APP_LONGEST: ClassVar[int] = 49
    VERSION: ClassVar[re.Pattern[str]] = re.compile(r'^\d{1,4}\.\d{1,4}\.\d{1,4}$')
    HOST: ClassVar[re.Pattern[str]] = re.compile(r'^(?=.{1,253}$)([a-z0-9-]{1,63}\.)+[a-z]{2,63}$')

    @classmethod
    def check_id(cls, app_id: str) -> None:
        """Refused unless it is an id an app can have: the publisher's name and the app's, dotted and lowercase."""
        if not cls.ID.match(app_id) or app_id.startswith('studio.'):
            raise AppRefused(
                'The manifest\'s "id" must be your name and the app\'s, dotted and lowercase: "acme.roadmap".'
            )

    def read(self, raw: Any, files: Collection[str]) -> Manifest:
        if not isinstance(raw, dict):
            raise AppRefused('manifest.json must hold one JSON object.')
        app_id = self._text(raw, 'id')
        self.check_id(app_id)
        version = self._text(raw, 'version')
        if not self.VERSION.match(version):
            raise AppRefused('The manifest\'s "version" must be three numbers, such as "1.4.0".')
        if raw.get('studioApi') not in self.STUDIO_APIS:
            raise AppRefused(f'The manifest\'s "studioApi" must be one Studio supports: {", ".join(self.STUDIO_APIS)}.')
        self._text(raw, 'name', longest=self.NAME_LONGEST)
        self._group(raw.get('group'))
        self._shows(raw.get('shows'))
        self._tab_ui(raw.get('adds'), files)
        ItemsReader().read(raw, files)
        ChatsReader().read(raw, files)
        PermissionsReader().read(raw.get('permissions'))
        self._connect(raw.get('network'))
        ServerReader().read(raw.get('server'), files)
        EventsReader().read(raw)
        ProfileReader().read(raw, files)
        return Manifest.of(raw)

    @staticmethod
    def _text(raw: dict, field: str, *, longest: int = 100) -> str:
        value = raw.get(field)
        if not isinstance(value, str) or not value.strip() or len(value) > longest:
            raise AppRefused(f'The manifest needs "{field}": text of at most {longest} characters.')
        return value.strip()

    def _group(self, group: Any) -> None:
        if not isinstance(group, dict):
            raise AppRefused('The manifest needs a "group" with its label, hint, section and icon.')
        for field in ('label', 'hint', 'icon'):
            self._text(group, field)
        if group.get('section') not in self.SECTIONS:
            raise AppRefused(f'The group\'s "section" must be one of {", ".join(self.SECTIONS)}.')

    def _shows(self, shows: Any) -> None:
        places = shows.get('in') if isinstance(shows, dict) else None
        if not isinstance(places, list) or not places or not set(places) <= set(self.SHOWS_IN):
            raise AppRefused(f'The manifest\'s "shows.in" must list where it shows: {", ".join(self.SHOWS_IN)}.')

    @staticmethod
    def _tab_ui(adds: Any, files: Collection[str]) -> None:
        tab = adds.get('tab') if isinstance(adds, dict) else None
        ui = tab.get('ui') if isinstance(tab, dict) else None
        BundleScreen.check(ui, files, named='The manifest\'s "adds.tab.ui"')

    def _connect(self, network: Any) -> None:
        if network is None:
            return
        hosts = network.get('connect', []) if isinstance(network, dict) else None
        if not isinstance(hosts, list) or not all(isinstance(host, str) and self.HOST.match(host) for host in hosts):
            raise AppRefused('The manifest\'s "network.connect" must list host names, such as "api.acme.dev".')
