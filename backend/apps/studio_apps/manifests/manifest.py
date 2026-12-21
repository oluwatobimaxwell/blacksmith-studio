"""`Manifest` — what an outside app's manifest declares, once read."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any

from apps.studio_apps.manifests.app_card import AppCard
from apps.studio_apps.manifests.app_place import AppPlace
from apps.studio_apps.manifests.app_skill import AppSkill
from apps.studio_apps.manifests.app_tool import AppTool
from apps.studio_apps.manifests.app_permission import AppPermission
from apps.studio_apps.manifests.app_profile import AppProfile
from apps.studio_apps.manifests.app_server import AppServer
from apps.studio_apps.manifests.permissions_reader import PermissionsReader
from apps.studio_apps.models.enums.tool_caller import ToolCaller

__all__ = ['Manifest']


@dataclass(frozen=True)
class Manifest:
    """The one place that knows where each part sits in a manifest's JSON."""

    id: str
    version: str
    name: str
    #: Its label, hint, section and icon in the launcher.
    group: dict[str, str]
    #: The kinds of chat its tab shows in.
    shows_in: tuple[str, ...]
    #: The bundle file its tab's screen starts from, under `ui/`.
    tab: AppPlace
    #: The outside addresses its screens and backend may reach.
    connect: tuple[str, ...]
    #: The tools its backend gives the agent, and the skills it teaches it.
    tools: tuple[AppTool, ...]
    skills: tuple[AppSkill, ...]
    #: The chats its screens may write a message in, for the person to send (`AppChatCall`).
    calls: tuple[str, ...]
    #: The cards it adds to the composer.
    cards: tuple[AppCard, ...]
    #: What it asks to reach of the workspace's data, required first.
    permissions: tuple[AppPermission, ...]
    #: The dated Studio API it is built for.
    studio_api: str
    #: How it presents itself on its page.
    profile: AppProfile
    #: The backend Studio runs for it, or none for an app with only screens.
    server: AppServer | None
    #: The data areas whose changes its backend is sent.
    events: tuple[str, ...]

    @classmethod
    def of(cls, raw: dict[str, Any]) -> Manifest:
        """A manifest `ManifestReader` has already checked."""
        return cls(
            id=raw['id'].strip(),
            version=raw['version'].strip(),
            name=raw['name'].strip(),
            studio_api=raw['studioApi'],
            tools=cls._tools(raw['adds'].get('tools')),
            skills=cls._skills(raw['adds'].get('skills')),
            calls=tuple(raw.get('calls') or []),
            cards=cls._cards(raw['adds'].get('composerCards')),
            permissions=cls.permissions_of(raw.get('permissions') or {}),
            group={field: raw['group'][field] for field in ('label', 'hint', 'section', 'icon')},
            shows_in=tuple(raw['shows']['in']),
            tab=AppPlace.of(raw['adds']['tab']),
            connect=tuple((raw.get('network') or {}).get('connect', [])),
            profile=AppProfile.of(raw),
            server=AppServer.of(raw.get('server')),
            events=tuple(raw.get('events') or ()),
        )

    @property
    def required(self) -> frozenset[str]:
        return frozenset(permission.scope for permission in self.permissions if not permission.is_optional)

    @property
    def optional(self) -> frozenset[str]:
        return frozenset(permission.scope for permission in self.permissions if permission.is_optional)

    @staticmethod
    def permissions_of(raw: dict[str, list[dict[str, str]]]) -> tuple[AppPermission, ...]:
        """A `permissions` `PermissionsReader` has already checked."""
        return tuple(
            AppPermission(
                *AppPermission.split(entry['scope']),
                reason=entry['reason'].strip(),
                is_optional=name == 'optional',
            )
            for name in PermissionsReader.LISTS
            for entry in raw.get(name) or []
        )

    def tools_for(self, caller: str) -> tuple[AppTool, ...]:
        return tuple(tool for tool in self.tools if caller in tool.callers)

    @staticmethod
    def _tools(raw: list[dict[str, Any]] | None) -> tuple[AppTool, ...]:
        return tuple(
            AppTool(
                name=item['name'],
                description=item['description'].strip(),
                callers=tuple(item.get('callers') or [ToolCaller.AGENT]),
            )
            for item in raw or []
        )

    @staticmethod
    def _cards(raw: list[dict[str, Any]] | None) -> tuple[AppCard, ...]:
        return tuple(
            AppCard(kind=card['kind'], label=card['label'].strip(), icon=card['icon'].strip(), place=AppPlace.of(card))
            for card in raw or []
        )

    @staticmethod
    def _skills(raw: list[dict[str, Any]] | None) -> tuple[AppSkill, ...]:
        return tuple(
            AppSkill(name=item['name'], description=item['description'].strip(), file=item.get('file', ''))
            for item in raw or []
        )
