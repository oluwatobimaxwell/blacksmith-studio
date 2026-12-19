"""`AppProfile`: how an outside app presents itself on its page, as its manifest says it."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any

from apps.studio_apps.manifests.app_screenshot import AppScreenshot

__all__ = ['AppProfile']


@dataclass(frozen=True)
class AppProfile:
    """Every part is optional: an app with none still shows its name, hint and icon."""

    description: str
    release_notes: str
    author_name: str
    author_url: str
    #: The author's logo, a path in the bundle under `ui/`.
    author_logo: str
    #: The app's logo, a path in the bundle under `ui/`.
    logo: str
    screenshots: tuple[AppScreenshot, ...]
    category: str
    license: str
    website: str
    support: str
    privacy: str
    terms: str

    @classmethod
    def of(cls, raw: dict[str, Any]) -> AppProfile:
        """The profile of a manifest `ProfileReader` has already checked."""
        author = raw.get('author') or {}
        links = raw.get('links') or {}
        return cls(
            description=(raw.get('description') or '').strip(),
            release_notes=(raw.get('releaseNotes') or '').strip(),
            author_name=(author.get('name') or '').strip(),
            author_url=author.get('url') or '',
            author_logo=author.get('logo') or '',
            logo=raw.get('logo') or '',
            screenshots=tuple(
                AppScreenshot(path=shot['path'], caption=(shot.get('caption') or '').strip())
                for shot in raw.get('screenshots') or []
            ),
            category=(raw.get('category') or '').strip(),
            license=(raw.get('license') or '').strip(),
            website=links.get('website') or '',
            support=links.get('support') or '',
            privacy=links.get('privacy') or '',
            terms=links.get('terms') or '',
        )
