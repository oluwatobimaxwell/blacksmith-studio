"""`ModelEndpoint` — where one run reaches the model, and with what."""
from __future__ import annotations

from dataclasses import dataclass
from typing import Any

__all__ = ['ModelEndpoint']


@dataclass(frozen=True)
class ModelEndpoint:
    """Sent with each run of a sandbox, which holds no credential of its
    own: the model gate, and the run's grant as the token."""

    url: str
    token: str

    @classmethod
    def parse(cls, value: Any) -> 'ModelEndpoint | None':
        """The endpoint in a run's payload, or None when it is not one."""
        if not isinstance(value, dict):
            return None
        url, token = value.get('url'), value.get('token')
        if not (isinstance(url, str) and url.startswith(('http://', 'https://'))):
            return None
        if not (isinstance(token, str) and token):
            return None
        return cls(url=url, token=token)
