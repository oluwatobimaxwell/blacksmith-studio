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

    @property
    def is_set_up(self) -> bool:
        return bool(settings.RENDERER_URL and settings.RENDERER_TOKEN)

    def run(self, job: str, data: dict[str, Any], *, seconds: int = SECONDS) -> dict[str, Any] | None:
        """The job's answer. `data["files"]`, when given, names links the service reads for the job."""
        return self._post(f'jobs/{job}', data, seconds=seconds)

    def browse(self, url: str, steps: list[dict[str, str]], *, seconds: int = SECONDS) -> dict[str, Any] | None:
        """A site after `steps` were taken on it in a fresh page: a screenshot, its address, title and text, the errors
        it logged, and the step that failed, if one did."""
        return self._post('browse', {'url': url, 'steps': steps}, seconds=seconds)

    def _post(self, path: str, data: dict[str, Any], *, seconds: int) -> dict[str, Any] | None:
        if not self.is_set_up:
            return None
        try:
            response = requests.post(
                f'{settings.RENDERER_URL}/{path}',
                json=data,
                headers={'Authorization': f'Bearer {settings.RENDERER_TOKEN}'},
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
