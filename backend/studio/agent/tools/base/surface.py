"""`Surface` — how the agent is working when it offers a tool: in a plain chat (beside a page, or later in the studio
area), or coding in the studio's Claude Code session."""

from __future__ import annotations

from enum import StrEnum

__all__ = ['Surface']


class Surface(StrEnum):
    CHAT = 'chat'
    CODE = 'code'

    @classmethod
    def everywhere(cls) -> frozenset[Surface]:
        return frozenset(cls)
