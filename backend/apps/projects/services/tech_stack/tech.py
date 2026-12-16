"""`Tech` — one technology a project is built with."""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class Tech:
    key: str
    name: str
    kind: str

    def as_dict(self) -> dict:
        return {'key': self.key, 'name': self.name, 'kind': self.kind}
