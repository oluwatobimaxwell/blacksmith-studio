"""`ProfileReader` — checking the parts of a manifest an app's page shows, saying what to fix in the developer's words."""

from __future__ import annotations

from collections.abc import Collection
from typing import Any, ClassVar

from apps.studio_apps.exceptions import AppRefused

__all__ = ['ProfileReader']


class ProfileReader:
    """Each part may be left out; one given must be what Studio can show."""

    IMAGES: ClassVar[tuple[str, ...]] = ('.png', '.jpg', '.jpeg', '.webp', '.svg')
    MAX_SCREENSHOTS: ClassVar[int] = 6
    LINKS: ClassVar[tuple[str, ...]] = ('website', 'support', 'privacy', 'terms')

    def read(self, raw: dict[str, Any], files: Collection[str]) -> None:
        self._text(raw, 'description', longest=4000)
        self._text(raw, 'releaseNotes', longest=2000)
        self._text(raw, 'category', longest=30)
        self._text(raw, 'license', longest=40)
        self._author(raw.get('author'), files)
        if raw.get('logo') is not None:
            self._image(raw['logo'], '"logo"', files)
        self._screenshots(raw.get('screenshots'), files)
        self._links(raw.get('links'))

    @staticmethod
    def _text(raw: dict, field: str, *, longest: int) -> None:
        value = raw.get(field)
        if value is not None and (not isinstance(value, str) or len(value) > longest):
            raise AppRefused(f'The manifest\'s "{field}" must be text of at most {longest} characters.')

    def _author(self, author: Any, files: Collection[str]) -> None:
        if author is None:
            return
        name = author.get('name') if isinstance(author, dict) else None
        if not isinstance(name, str) or not name.strip() or len(name) > 60:
            raise AppRefused('The manifest\'s "author" needs a "name" of at most 60 characters.')
        if author.get('url') is not None:
            self._address(author['url'], '"author.url"')
        if author.get('logo') is not None:
            self._image(author['logo'], '"author.logo"', files)

    def _image(self, path: Any, field: str, files: Collection[str]) -> None:
        if not isinstance(path, str) or not path.startswith('ui/') or not path.lower().endswith(self.IMAGES):
            raise AppRefused(
                f'The manifest\'s {field} must name an image in the bundle under ui/, such as "ui/media/logo.png".'
            )
        if path not in files:
            raise AppRefused(f'The bundle has no {path}, which {field} names.')

    def _screenshots(self, shots: Any, files: Collection[str]) -> None:
        if shots is None:
            return
        if not isinstance(shots, list) or len(shots) > self.MAX_SCREENSHOTS:
            raise AppRefused(f'The manifest\'s "screenshots" must list at most {self.MAX_SCREENSHOTS} images.')
        for shot in shots:
            if not isinstance(shot, dict):
                raise AppRefused('Each of the manifest\'s "screenshots" needs a "path", and may have a "caption".')
            self._image(shot.get('path'), '"screenshots"', files)
            self._text(shot, 'caption', longest=80)

    def _links(self, links: Any) -> None:
        if links is None:
            return
        if not isinstance(links, dict) or not set(links) <= set(self.LINKS):
            raise AppRefused(f'The manifest\'s "links" may name only {", ".join(self.LINKS)}.')
        for name, address in links.items():
            self._address(address, f'"links.{name}"')

    @staticmethod
    def _address(address: Any, field: str) -> None:
        if not isinstance(address, str) or not address.startswith('https://') or len(address) > 300:
            raise AppRefused(f"The manifest's {field} must be an https:// address.")
