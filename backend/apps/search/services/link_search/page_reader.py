"""`PageReader` — the head of a public https page someone linked to, read without letting the link reach inside."""

from __future__ import annotations

from urllib.parse import urljoin, urlparse

import requests

from utils.pinned_adapter import PinnedAdapter
from utils.public_address import PublicAddress

__all__ = ['PageReader']

#: The head is all a preview needs, and it comes first.
_MAX_BYTES = 512_000
_MAX_REDIRECTS = 3
_TIMEOUT = (3, 5)
_HEADERS = {
    'User-Agent': 'Mozilla/5.0 (compatible; BlacksmithBot/1.0; link preview)',
    'Accept': 'text/html,application/xhtml+xml',
}


class PageReader:
    """Only https, so every request is pinned to the address that was checked: a name resolving somewhere private, or
    re-resolving there between the check and the call, is never dialled. Every redirect is checked the same way."""

    def html(self, url: str) -> tuple[str, str] | None:
        """The page's HTML, up to the cap, and the address it ended at; None for anything that is not a public https
        HTML page that answers."""
        current = url
        for _ in range(_MAX_REDIRECTS + 1):
            response = self._get(current)
            if response is None:
                return None
            location = response.headers.get('location')
            if response.is_redirect and location:
                response.close()
                current = urljoin(current, location)
                continue
            with response:
                if response.status_code >= 400 or 'html' not in response.headers.get('content-type', '').lower():
                    return None
                return self._read(response), current
        return None

    @staticmethod
    def _get(url: str) -> requests.Response | None:
        parts = urlparse(url)
        address = PublicAddress.of(parts.hostname) if parts.scheme == 'https' and parts.hostname else None
        if address is None:
            return None
        session = requests.Session()
        session.mount('https://', PinnedAdapter(address))
        # The pinned pool dials the address, so the site's name goes in `Host` by hand.
        headers = {**_HEADERS, 'Host': parts.netloc}
        try:
            return session.get(url, headers=headers, timeout=_TIMEOUT, stream=True, allow_redirects=False)
        except requests.RequestException:
            return None

    @staticmethod
    def _read(response: requests.Response) -> str:
        chunks: list[bytes] = []
        total = 0
        for chunk in response.iter_content(chunk_size=16_384):
            chunks.append(chunk)
            total += len(chunk)
            if total >= _MAX_BYTES:
                break
        return b''.join(chunks).decode(response.encoding or 'utf-8', errors='replace')
