"""`RepoBranches` — what GitHub says about a repository's branches, for deciding a push."""

from __future__ import annotations

from urllib.parse import quote

import httpx

from apps.sandboxes.services.git_gate.push_commands import PushRefused

__all__ = ['RepoBranches']

GITHUB_API = 'https://api.github.com'
UNSURE = 'GitHub could not say which branches are protected, so nothing was pushed. Try again.'


class RepoBranches:
    """Asked lazily, once each: a push that touches only new branches asks only for the default."""

    def __init__(self, *, repo: str, credential: str, transport: httpx.BaseTransport | None = None) -> None:
        self._repo = repo
        self._client = httpx.Client(
            timeout=httpx.Timeout(15.0), transport=transport,
            headers={'authorization': f'Bearer {credential}', 'accept': 'application/vnd.github+json'},
        )
        self._default: str | None = None

    def default(self) -> str:
        if self._default is None:
            self._default = self._get(f'/repos/{self._repo}').json()['default_branch']
        return self._default

    def is_protected(self, name: str) -> bool:
        """A branch GitHub protects. One that does not exist yet is not."""
        answer = self._get(f'/repos/{self._repo}/branches/{quote(name, safe="")}', missing_ok=True)
        return answer is not None and bool(answer.json().get('protected'))

    def close(self) -> None:
        self._client.close()

    def _get(self, path: str, *, missing_ok: bool = False) -> httpx.Response | None:
        try:
            answer = self._client.get(f'{GITHUB_API}{path}')
        except httpx.HTTPError as exc:
            raise PushRefused(UNSURE) from exc
        if missing_ok and answer.status_code == 404:
            return None
        if answer.status_code != 200:
            raise PushRefused(UNSURE)
        return answer
