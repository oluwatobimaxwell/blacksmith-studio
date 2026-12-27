"""`Renderer` — the renderer service (`services/renderer`), which runs a named job in a headless browser page: data in,
a JSON answer out. Any feature calls it by its jobs' names. Answers None when the service is not set up or fails, so
the caller carries on without it."""

from __future__ import annotations

import base64
import logging
from typing import Any

import requests
from django.conf import settings

__all__ = ['Renderer']

logger = logging.getLogger(__name__)


class Renderer:
    SECONDS = 60

    def __init__(self, url: str | None = None, token: str | None = None) -> None:
        self._url = settings.RENDERER_URL if url is None else url
        self._token = settings.RENDERER_TOKEN if token is None else token

    @classmethod
    def for_boxes(cls) -> 'Renderer':
        """The one on the sandbox network, which can open an app running in a sandbox."""
        return cls(settings.BOX_BROWSER_URL, settings.BOX_BROWSER_TOKEN)

    @property
    def is_set_up(self) -> bool:
        return bool(self._url and self._token)

    def run(self, job: str, data: dict[str, Any], *, seconds: int = SECONDS) -> dict[str, Any] | None:
        """The job's answer. `data["files"]`, when given, names links the service reads for the job."""
        return self._post(f'jobs/{job}', data, seconds=seconds)

    def browse(
        self, url: str, steps: list[dict[str, str]], *, box: str = '', seconds: int = SECONDS,
    ) -> dict[str, Any] | None:
        """A site after `steps` were taken on it in a fresh page: a screenshot, its address, title and text, the errors
        it logged, and the step that failed, if one did; or `unopened`, why its first page did not open. With `box`, the
        site is an app running in that sandbox, at `localhost`."""
        return self._post('browse', {'url': url, 'steps': steps, 'box': box}, seconds=seconds)

    def _post(self, path: str, data: dict[str, Any], *, seconds: int) -> dict[str, Any] | None:
        if not self.is_set_up:
            return None
        try:
            response = requests.post(
                f'{self._url}/{path}',
                json=data,
                headers={'Authorization': f'Bearer {self._token}'},
                timeout=seconds,
            )
            response.raise_for_status()
            answer = response.json()
        except (requests.RequestException, ValueError):
            logger.warning('renderer: %s failed', path, exc_info=True)
            return None
        return answer if isinstance(answer, dict) else None

    @staticmethod
    def data_url_bytes(value: Any) -> bytes | None:
        """The bytes of a data URL a job answered with, such as a picture."""
        if not isinstance(value, str) or not value.startswith('data:') or ',' not in value:
            return None
        return base64.b64decode(value.split(',', 1)[1])
