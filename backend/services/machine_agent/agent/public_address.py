"""`PublicAddress` — where this server is reached from the internet, as the server itself sees it."""

from __future__ import annotations

import ipaddress
import logging
import os
import urllib.request

__all__ = ['PublicAddress']

logger = logging.getLogger('agent')

#: Cloudflare's trace answers with the address a request came from: `ip=34.187.112.74`.
TRACE_URL = 'https://1.1.1.1/cdn-cgi/trace'
TIMEOUT_SECONDS = 5


class PublicAddress:
    """Said by the server rather than read from its connection to us, which can arrive through proxies that hide
    where it came from. `BLACKSMITH_PUBLIC_IP` names it outright, for a server that knows better. Empty when it cannot
    be found or is not a public address."""

    def __init__(self, url: str = TRACE_URL) -> None:
        self._url = url

    def find(self) -> str:
        found = os.environ.get('BLACKSMITH_PUBLIC_IP', '').strip() or self._traced()
        return found if self._is_public(found) else ''

    def _traced(self) -> str:
        try:
            with urllib.request.urlopen(self._url, timeout=TIMEOUT_SECONDS) as response:
                text = response.read(4096).decode('utf-8', 'replace')
        except OSError as exc:
            logger.info('Could not find this server\'s public address (%s).', exc)
            return ''
        return next((line.removeprefix('ip=').strip() for line in text.splitlines() if line.startswith('ip=')), '')

    @staticmethod
    def _is_public(address: str) -> bool:
        try:
            return ipaddress.ip_address(address).is_global
        except ValueError:
            return False
