"""`Manifest` — what an outside app's manifest declares, once read."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any

from apps.studio_apps.manifests.app_profile import AppProfile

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
    tab_ui: str
    #: The outside addresses its screens and backend may reach.
    connect: tuple[str, ...]
    #: The dated Studio API it is built for.
    studio_api: str
    #: How it presents itself on its page.
    profile: AppProfile

    @classmethod
    def of(cls, raw: dict[str, Any]) -> Manifest:
        """A manifest `ManifestReader` has already checked."""
        return cls(
            id=raw['id'].strip(),
            version=raw['version'].strip(),
            name=raw['name'].strip(),
            studio_api=raw['studioApi'],
            group={field: raw['group'][field] for field in ('label', 'hint', 'section', 'icon')},
            shows_in=tuple(raw['shows']['in']),
            tab_ui=raw['adds']['tab']['ui'],
            connect=tuple((raw.get('network') or {}).get('connect', [])),
            profile=AppProfile.of(raw),
        )
