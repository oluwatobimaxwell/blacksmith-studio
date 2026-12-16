"""A hostname the backend sent, accepted only as one label under our domain."""
from __future__ import annotations

import re

from services.preview_host.server.config import config
from services.preview_host.server.errors import HostError

__all__ = ['RequestHostname']


class RequestHostname:
    LABEL = re.compile(r'[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?')

    @classmethod
    def parse(cls, body: dict) -> str:
        hostname = str(body.get('hostname') or '').lower()
        label = hostname.removesuffix(f'.{config.domain}')
        if not config.owns_hostname(hostname) or not cls.LABEL.fullmatch(label):
            raise HostError('hostname is not under the preview domain', 400)
        return hostname
