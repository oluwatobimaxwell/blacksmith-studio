"""`RestVendorClient` — calling a payment vendor's JSON API.

Bearer-key auth from a setting, a bounded timeout, and one error type
for every way a call can fail, so a failed charge can never be mistaken
for a completed one by a caller that forgot to check. A provider sets
`API_BASE`, `SECRET_SETTING` and `ERROR`, and says what success looks
like in a body when its vendor answers 200 to a refusal.
"""

from __future__ import annotations

from typing import ClassVar

import requests
from django.conf import settings

__all__ = ['RestVendorClient', 'RestVendorError']


class RestVendorError(Exception):
    """The vendor returned a transport error or a non-success body."""


class RestVendorClient:
    #: The vendor's API root. Hardcoded rather than configured: test and
    #: live are chosen by which key is set, not by which host is called.
    API_BASE: ClassVar[str]

    #: Settings name holding the key that authorises calls.
    SECRET_SETTING: ClassVar[str]

    #: Raised for every failure, so a caller catches the vendor it asked for.
    ERROR: ClassVar[type[Exception]] = RestVendorError

    #: Long enough for a cold edge, short enough not to hold a web worker.
    #: Per phase in `requests`, not a deadline for the whole call.
    TIMEOUT_SECONDS: ClassVar[int] = 20

    def is_success_body(self, payload: dict) -> bool:
        """Whether a 200 actually means success. Vendors disagree: a
        boolean `status`, the string 'success', or nothing at all."""
        return True

    def post(self, path: str, body: dict) -> dict:
        return self.request('POST', path, json=body)

    def get(self, path: str) -> dict:
        return self.request('GET', path)

    def request(self, method: str, path: str, **kwargs) -> dict:
        key = getattr(settings, self.SECRET_SETTING, '')
        if not key:
            raise self.ERROR(f'{self.SECRET_SETTING} not configured')

        try:
            response = requests.request(
                method,
                f'{self.API_BASE}{path}',
                headers={'Authorization': f'Bearer {key}', 'Content-Type': 'application/json'},
                timeout=self.TIMEOUT_SECONDS,
                **kwargs,
            )
        except requests.RequestException as exc:
            raise self.ERROR(f'{method} {path} failed: {exc}') from exc

        try:
            payload = response.json()
        except ValueError as exc:
            raise self.ERROR(f'{method} {path} returned {response.status_code}, not JSON') from exc

        if not response.ok or not self.is_success_body(payload):
            raise self.ERROR(f'{method} {path} refused: {payload.get("message") or payload}')
        return payload
