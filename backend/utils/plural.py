"""`plural(3, 'task')` → `3 tasks`; `plural(1, 'task')` → `1 task`. Only the -s case."""

from __future__ import annotations

__all__ = ['plural']


def plural(count: int, word: str) -> str:
    return f'{count} {word}' if count == 1 else f'{count} {word}s'
