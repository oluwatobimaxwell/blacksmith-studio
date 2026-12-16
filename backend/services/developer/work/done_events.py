"""`DoneEvents` — the `done` event each kind of run ends on."""

from __future__ import annotations

from typing import TYPE_CHECKING, Any

if TYPE_CHECKING:
    from services.developer.implement import ImplementPass

__all__ = ['BUSY', 'NO_CREDIT', 'DoneEvents']

#: Said to whoever is waiting, because they can act on it.
BUSY = 'Another job is using this checkout right now. Try again in a few minutes.'
NO_CREDIT = 'There is not enough credit left to run this.'


class DoneEvents:
    """Every run ends on one `done` event, never an exception: a run that
    raises leaves whoever is watching looking at its last line, with no way
    to tell a slow step from a dead one."""

    @staticmethod
    def implemented(outcome: 'ImplementPass') -> dict[str, Any]:
        """The shape `Implementer` ends on, for the refusals that never reach it."""
        return {'kind': 'done', 'ok': outcome.ok, 'outcome': outcome}
