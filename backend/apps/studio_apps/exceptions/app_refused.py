"""`AppRefused` — a change to an installed app that cannot be made, said for the person."""

from __future__ import annotations

from utils.refusal import Refusal

__all__ = ['AppRefused']


class AppRefused(Refusal):
    pass
