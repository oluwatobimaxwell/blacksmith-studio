"""`SignedObject` — one object in the bucket, reached through signed URLs."""
from __future__ import annotations

import urllib.request

__all__ = ['SignedObject']

TIMEOUT_SECONDS = 60


class SignedObject:
    """Plain HTTP against a URL the backend signed. Raises
    `urllib.error.URLError` (or `OSError`) when the bucket cannot be reached
    or refuses."""

    @staticmethod
    def get(url: str) -> bytes:
        with urllib.request.urlopen(url, timeout=TIMEOUT_SECONDS) as response:
            return response.read()

    @staticmethod
    def put(url: str, body: bytes) -> None:
        request = urllib.request.Request(url, data=body, method='PUT')
        with urllib.request.urlopen(request, timeout=TIMEOUT_SECONDS):
            pass
