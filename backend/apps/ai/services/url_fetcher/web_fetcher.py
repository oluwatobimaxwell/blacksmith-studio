"""`WebFetcher` — SSRF-guarded URL reader for the `read_url` tool.

DeepSeek's native web search covers *searching* but has no URL-fetch,
so reading a link the user pasted is on us. This is the security-
critical part: it fetches an arbitrary user-supplied URL from *our
server*, which can reach internal services (Postgres, Redis) and the
cloud metadata endpoint (169.254.169.254). So before any request it
resolves the host and refuses private / loopback / link-local /
reserved addresses, allows only http(s), caps size + time, and
re-validates every redirect hop.

HTML → text is a deliberately crude regex strip (no bs4/lxml in the
dependency set): drop script/style, unwrap tags, unescape entities,
collapse whitespace — enough to hand a page's prose to the model.
"""

from __future__ import annotations

import html
import ipaddress
import re
import socket
from urllib.parse import urljoin, urlparse, urlunparse

import requests

from apps.ai.services.url_fetcher.fetched_page import FetchedPage
from apps.ai.services.url_fetcher.web_fetch_error import WebFetchError

_MAX_BYTES = 2_000_000
_MAX_TEXT_CHARS = 60_000
_MAX_REDIRECTS = 4
_TIMEOUT = (5, 15)  # (connect, read) seconds
_USER_AGENT = 'BlacksmithBot/1.0 (+https://theblacksmith.studio)'

_SCRIPT_STYLE_RE = re.compile(
    r'<(script|style|noscript)\b[^>]*>.*?</\1>', re.I | re.S,
)
_TAG_RE = re.compile(r'<[^>]+>')
_TITLE_RE = re.compile(r'<title\b[^>]*>(.*?)</title>', re.I | re.S)
_WS_RE = re.compile(r'[ \t\r\f\v]+')
_BLANKLINES_RE = re.compile(r'\n\s*\n\s*')


class WebFetcher:
    def fetch(self, url: str) -> FetchedPage:
        current = self._require_http(url)
        for _ in range(_MAX_REDIRECTS + 1):
            self._assert_public_host(current)
            resp = requests.get(
                current,
                headers={'User-Agent': _USER_AGENT, 'Accept': 'text/html,*/*'},
                timeout=_TIMEOUT,
                stream=True,
                allow_redirects=False,
            )
            location = resp.headers.get('location')
            if resp.is_redirect and location:
                resp.close()
                current = self._require_http(urljoin(current, location))
                continue
            return self._read(resp, current)
        raise WebFetchError('Too many redirects.')

    # ── validation ────────────────────────────────────────────────────

    @staticmethod
    def _require_http(url: str) -> str:
        parts = urlparse(url.strip())
        if parts.scheme not in ('http', 'https') or not parts.hostname:
            raise WebFetchError('Only public http(s) URLs can be read.')
        return urlunparse(parts)

    @staticmethod
    def _assert_public_host(url: str) -> None:
        host = urlparse(url).hostname or ''
        try:
            infos = socket.getaddrinfo(host, None)
        except OSError as exc:
            raise WebFetchError(f"Couldn't resolve host {host!r}.") from exc
        # DNS-rebinding note: we validate the resolved IPs but don't pin
        # them into the connection, so a host that re-resolves between
        # this check and the GET could still slip through. Acceptable for
        # now; revisit with a pinned-IP transport if this ever reads
        # untrusted bulk input.
        for info in infos:
            ip = ipaddress.ip_address(info[4][0])
            if (
                ip.is_private or ip.is_loopback or ip.is_link_local
                or ip.is_reserved or ip.is_multicast or ip.is_unspecified
            ):
                raise WebFetchError(
                    f'Refusing to fetch a non-public address ({ip}).',
                )

    # ── read + extract ────────────────────────────────────────────────

    def _read(self, resp, final_url: str) -> FetchedPage:
        try:
            if resp.status_code >= 400:
                raise WebFetchError(f'The page returned HTTP {resp.status_code}.')
            content_type = resp.headers.get('content-type', '')
            raw = self._read_capped(resp)
        finally:
            resp.close()

        body = raw.decode(resp.encoding or 'utf-8', errors='replace')
        if 'html' in content_type.lower() or _TITLE_RE.search(body):
            title, text = self._html_to_text(body)
        else:
            title, text = '', body.strip()
        return FetchedPage(
            url=final_url,
            title=title,
            text=text[:_MAX_TEXT_CHARS],
            content_type=content_type,
        )

    @staticmethod
    def _read_capped(resp) -> bytes:
        chunks: list[bytes] = []
        total = 0
        for chunk in resp.iter_content(chunk_size=16_384):
            total += len(chunk)
            if total > _MAX_BYTES:
                raise WebFetchError('The page is too large to read.')
            chunks.append(chunk)
        return b''.join(chunks)

    @staticmethod
    def _html_to_text(body: str) -> tuple[str, str]:
        title_match = _TITLE_RE.search(body)
        title = html.unescape(_TAG_RE.sub('', title_match.group(1)).strip()) \
            if title_match else ''
        stripped = _SCRIPT_STYLE_RE.sub(' ', body)
        text = _TAG_RE.sub(' ', stripped)
        text = html.unescape(text)
        text = _WS_RE.sub(' ', text)
        text = _BLANKLINES_RE.sub('\n\n', text).strip()
        return title, text
