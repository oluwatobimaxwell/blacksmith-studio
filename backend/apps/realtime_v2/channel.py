from __future__ import annotations

import re
from dataclasses import dataclass

from apps.realtime_v2.utils import ChannelKind

_NAME = re.compile(r'^(?P<kind>[a-z_]+):(?P<key>[A-Za-z0-9_-]{1,64})$')


@dataclass(frozen=True)
class Channel:
    """A named place messages are delivered to, written `<kind>:<key>`."""

    kind: ChannelKind
    key: str

    @classmethod
    def parse(cls, name: object) -> Channel | None:
        match = _NAME.match(name) if isinstance(name, str) else None
        if match is None or match['kind'] not in ChannelKind:
            return None
        return cls(kind=ChannelKind(match['kind']), key=match['key'])

    @property
    def name(self) -> str:
        return f'{self.kind}:{self.key}'

    @property
    def group(self) -> str:
        # Channel-layer group names only allow `[A-Za-z0-9._-]`.
        return f'rt2.{self.kind}.{self.key}'
