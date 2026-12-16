"""A `WorkContext` that reaches nothing: no GitHub, no agent, no lock."""

from __future__ import annotations

from contextlib import contextmanager
from pathlib import Path
from types import SimpleNamespace
from typing import Any, Callable
from unittest.mock import MagicMock

from services.developer.spend import Spend
from services.developer.work.context import WorkContext

CHECKOUT = Path('/workspace/p-1')


class FakeCheckout:
    """The lock and the refresh, recorded. `held` shows what ran inside the lock."""

    def __init__(self, *, won: bool = True, ready_raises: Exception | None = None, held: list | None = None) -> None:
        self.path = CHECKOUT
        self.held = held if held is not None else []
        self._won = won
        self.ensure_ready = MagicMock(return_value=CHECKOUT, side_effect=ready_raises)

    @contextmanager
    def exclusive(self):
        self.held.append('in')
        yield self._won
        self.held.append('out')

    def refusal(self, exc: Exception) -> str:
        return 'The repository could not be prepared.'


def work_double(
    *,
    checkout: FakeCheckout | None = None,
    agent: Any = None,
    github: Any = None,
    spend: Callable[[str], Any] | None = None,
    repo: str = 'owner/atlas',
) -> WorkContext:
    work = WorkContext(
        SimpleNamespace(id='p-1', repo_full_name=repo),
        github=github or MagicMock(),
        agent=agent or MagicMock(),
        checkout=checkout or FakeCheckout(),
    )
    work.spend = spend or (lambda kind: Spend(kind=kind))
    return work


def affordable_spend() -> MagicMock:
    spend = MagicMock(kwargs={})
    spend.afford.return_value = True
    return spend
