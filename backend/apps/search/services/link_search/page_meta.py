"""`PageMeta` — what a page says about itself in its head: the tags a link preview is drawn from."""

from __future__ import annotations

from html.parser import HTMLParser
from urllib.parse import urljoin, urlparse

__all__ = ['PageMeta']

#: The tags read, each preview field from the first of its names the page gives.
_FIELDS = {
    'title': ('og:title', 'twitter:title'),
    'description': ('og:description', 'twitter:description', 'description'),
    'image': ('og:image', 'og:image:url', 'twitter:image', 'twitter:image:src'),
    'site_name': ('og:site_name', 'application-name'),
}
_LIMITS = {'title': 200, 'description': 300, 'image': 2000, 'site_name': 80}


class PageMeta(HTMLParser):
    """Reads the `<meta>` tags and the `<title>` of a page's head, stopping at its body."""

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self._tags: dict[str, str] = {}
        self._title: list[str] = []
        self._in_title = False
        self._done = False

    @classmethod
    def of(cls, html: str, page_url: str) -> dict[str, str]:
        """The preview's fields, each trimmed, the image made absolute and only kept when it is https."""
        parser = cls()
        parser.feed(html)
        fields = {field: parser._first(names) for field, names in _FIELDS.items()}
        fields['title'] = fields['title'] or ' '.join(''.join(parser._title).split())
        image = urljoin(page_url, fields['image']) if fields['image'] else ''
        fields['image'] = image if urlparse(image).scheme == 'https' else ''
        fields['site_name'] = fields['site_name'] or (urlparse(page_url).hostname or '').removeprefix('www.')
        return {field: ' '.join(value.split())[: _LIMITS[field]] for field, value in fields.items()}

    def _first(self, names: tuple[str, ...]) -> str:
        return next((self._tags[name] for name in names if self._tags.get(name)), '')

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        if self._done:
            return
        if tag == 'body':
            self._done = True
        elif tag == 'title':
            self._in_title = True
        elif tag == 'meta':
            attributes = {key.lower(): value or '' for key, value in attrs}
            name = (attributes.get('property') or attributes.get('name') or '').lower()
            if name and name not in self._tags:
                self._tags[name] = attributes.get('content', '')

    def handle_endtag(self, tag: str) -> None:
        if tag == 'title':
            self._in_title = False

    def handle_data(self, data: str) -> None:
        if self._in_title and not self._done:
            self._title.append(data)
