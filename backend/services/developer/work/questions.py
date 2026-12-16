"""`Questions` — asking the agent about the codebase."""

from __future__ import annotations

from typing import Any, Iterator

from services.developer.spend import Spend
from services.developer.work.context import WorkContext

__all__ = ['Questions']


class Questions:
    """Each answer is read from the checkout, made current and held for it.
    None, or no events, when another job has the checkout."""

    def __init__(self, work: WorkContext) -> None:
        self._work = work

    def ask(self, prompt: str) -> str | None:
        spend = self._work.spend(Spend.QUESTION)
        checkout = self._work.checkout
        with checkout.exclusive() as won:
            if not won:
                return None
            return self._work.agent.ask(cwd=checkout.ensure_ready(), prompt=prompt, **spend.kwargs)

    def find(self, what: str) -> str | None:
        spend = self._work.spend(Spend.QUESTION)
        checkout = self._work.checkout
        with checkout.exclusive() as won:
            if not won:
                return None
            return self._work.agent.find(cwd=checkout.ensure_ready(), what=what, **spend.kwargs)

    def watch_find(self, what: str) -> Iterator[dict[str, Any]]:
        spend = self._work.spend(Spend.QUESTION)
        checkout = self._work.checkout
        with checkout.exclusive() as won:
            if not won:
                return
            yield from self._work.agent.watch_find(cwd=checkout.ensure_ready(), what=what, **spend.kwargs)

    def watch(
        self, prompt: str, *, schema: dict[str, Any] | None = None, kind: str = Spend.QUESTION,
    ) -> Iterator[dict[str, Any]]:
        """One event per step. With a `schema`, the `done` event carries the
        answer as `structured`, shaped by it or absent."""
        spend = self._work.spend(kind)
        checkout = self._work.checkout
        with checkout.exclusive() as won:
            if not won:
                return
            yield from self._work.agent.watch(
                cwd=checkout.ensure_ready(), prompt=prompt, schema=schema, **spend.kwargs,
            )
