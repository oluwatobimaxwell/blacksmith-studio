"""`spoken_list(['api', 'worker', 'web'])` → `api, worker and web`, as a sentence names several things."""

from __future__ import annotations

from typing import Sequence

__all__ = ['spoken_list']


def spoken_list(items: Sequence[str]) -> str:
    if len(items) < 2:
        return ''.join(items)
    return f'{", ".join(items[:-1])} and {items[-1]}'
