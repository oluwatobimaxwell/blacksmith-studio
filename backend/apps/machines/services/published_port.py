"""`PublishedPort` — a container port its runner reports as published on the server, read back from its text."""

from __future__ import annotations

import re
from dataclasses import dataclass

__all__ = ['PublishedPort']

#: `5432→5432/tcp`, or `127.0.0.1:6379→6379/tcp` when bound to one address.
PATTERN = re.compile(r'^(?:(?P<address>.+):)?(?P<host>\d+)→(?P<inside>\d+)/')


@dataclass(frozen=True)
class PublishedPort:
    #: The server address it is bound to, or empty for every address.
    address: str
    host: int
    inside: int

    @classmethod
    def read(cls, text: object) -> PublishedPort | None:
        found = PATTERN.match(str(text))
        if found is None:
            return None
        return cls(address=found['address'] or '', host=int(found['host']), inside=int(found['inside']))
