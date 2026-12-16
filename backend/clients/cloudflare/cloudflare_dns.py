"""`CloudflareDns` — DNS records in one Cloudflare zone, with a token allowed to edit that zone's DNS alone."""

from __future__ import annotations

import json
import urllib.error
import urllib.parse
import urllib.request

from clients.cloudflare.errors import CloudflareError

__all__ = ['CloudflareDns']

API = 'https://api.cloudflare.com/client/v4'
TIMEOUT_SECONDS = 15


class CloudflareDns:
    def __init__(self, token: str, zone_id: str) -> None:
        self._token = token
        self._zone = zone_id

    def create_a(self, name: str, address: str) -> str:
        """An A record, not proxied: the server answers itself, certificates and all. Its id."""
        found = self._call('POST', '/dns_records', {'type': 'A', 'name': name, 'content': address, 'ttl': 60, 'proxied': False})
        return str(found['id'])

    def find_a(self, name: str) -> str:
        """The id of the A record of exactly this name, or nothing."""
        found = self._call('GET', f'/dns_records?type=A&name={urllib.parse.quote(name)}')
        return str(found[0]['id']) if found else ''

    def point(self, record_id: str, address: str) -> None:
        self._call('PATCH', f'/dns_records/{record_id}', {'content': address})

    def delete(self, record_id: str) -> None:
        self._call('DELETE', f'/dns_records/{record_id}')

    def _call(self, method: str, route: str, body: dict | None = None) -> dict | list:
        request = urllib.request.Request(
            f'{API}/zones/{self._zone}{route}',
            data=json.dumps(body).encode() if body is not None else None,
            method=method,
            headers={'Authorization': f'Bearer {self._token}', 'Content-Type': 'application/json'},
        )
        try:
            with urllib.request.urlopen(request, timeout=TIMEOUT_SECONDS) as answer:
                return json.loads(answer.read() or b'{}').get('result') or {}
        except urllib.error.HTTPError as exc:
            raise CloudflareError(f'{method} {route}: {exc.code} {exc.read()[:300]!r}') from exc
        except OSError as exc:
            raise CloudflareError(f'{method} {route}: {exc}') from exc
