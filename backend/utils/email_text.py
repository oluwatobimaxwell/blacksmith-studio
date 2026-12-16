"""`EmailText` — the plain-text version of an HTML email.

What a text-only client, a screen reader in plain mode, and a preview
pane show. Stripping the tags left the stylesheet, the hidden inbox
preview and the layout's whitespace in it; this reads the HTML instead.
Links keep their address beside their words, and blocks stay apart."""

from __future__ import annotations

import re
from html.parser import HTMLParser

#: Tags whose contents are never text: the head, styles, scripts.
_SKIPPED = {'head', 'style', 'script', 'title'}
#: Tags that end a line.
_BREAKS = {'br', 'p', 'div', 'tr', 'h1', 'h2', 'h3', 'h4', 'li', 'table'}
#: Zero-width characters the inbox preview is padded with.
_INVISIBLE = re.compile('[͏​‌‍﻿­]')


class _Reader(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.parts: list[str] = []
        self._skip = 0
        self._hidden = 0
        self._links: list[tuple[str, int]] = []

    def handle_starttag(self, tag, attrs):
        attributes = dict(attrs)
        style = (attributes.get('style') or '').replace(' ', '').lower()
        if tag in _SKIPPED:
            self._skip += 1
        elif tag == 'div' and 'display:none' in style:
            self._hidden += 1
        elif tag == 'a':
            self._links.append((attributes.get('href') or '', len(self.parts)))
        if tag in _BREAKS:
            self.parts.append('\n')

    def handle_endtag(self, tag):
        if tag in _SKIPPED:
            self._skip = max(0, self._skip - 1)
        elif tag == 'div' and self._hidden:
            self._hidden -= 1
        elif tag == 'a' and self._links:
            href, start = self._links.pop()
            label = ''.join(self.parts[start:]).strip()
            if href.startswith('http') and label and href not in label:
                self.parts.append(f': {href}')
        if tag in _BREAKS:
            self.parts.append('\n')

    def handle_data(self, data):
        if not self._skip and not self._hidden:
            self.parts.append(data)


class EmailText:
    @staticmethod
    def from_html(html: str) -> str:
        reader = _Reader()
        reader.feed(html)
        text = _INVISIBLE.sub('', ''.join(reader.parts))
        lines = [re.sub(r'[ \t ]+', ' ', line).strip() for line in text.splitlines()]
        return re.sub(r'\n{3,}', '\n\n', '\n'.join(lines)).strip()
