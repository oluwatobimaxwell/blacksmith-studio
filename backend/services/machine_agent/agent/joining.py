"""`Joining` — swapping the install command's one-time token for a secret of our own."""

from __future__ import annotations

import json
import urllib.error
import urllib.request

__all__ = ['JoinRefused', 'Joining']


class JoinRefused(Exception):
    """The token was used already, or has run out: a new command has to be made."""


class Joining:
    def __init__(self, url: str) -> None:
        self._url = f'{url}/api/machines/join/'

    def join(self, token: str, facts: dict) -> dict:
        """`{'machine', 'name', 'secret'}`. Raises `JoinRefused` for a token no good, `OSError` when we cannot be
        reached."""
        request = urllib.request.Request(
            self._url, data=json.dumps({'token': token, 'facts': facts}).encode(), method='POST',
            headers={'Content-Type': 'application/json', 'User-Agent': 'blacksmith-machine-agent'},
        )
        try:
            with urllib.request.urlopen(request, timeout=20) as answer:
                return json.loads(answer.read())
        except urllib.error.HTTPError as exc:
            if exc.code == 403:
                raise JoinRefused(json.loads(exc.read() or b'{}').get('detail', 'This link no longer works.')) from exc
            raise OSError(f'joining answered {exc.code}') from exc
