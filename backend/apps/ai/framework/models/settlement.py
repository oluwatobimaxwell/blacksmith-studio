"""`UsageSettlement` — one call's tokens, written down and paid for.

Recording and charging are one step here because the call is its own
billing unit: one row, one debit, the same numbers on both. Anything
that makes a single provider call and then returns — a codebase agent
run, a summary, a one-shot classification — wants exactly this, and
before it existed each such caller either wrote half of it or, more
often, wrote the row and quietly never charged for it.

A chat turn is deliberately *not* this shape and must not use it. A
turn makes many provider calls that have to fold into one debit, so it
records per call and charges once at the end — `AIModel.metered_turn`
owns that, and settling per call inside a turn would bill it twice.

Never raises. The call already happened and its answer is already in
the caller's hands; a ledger that will not write, or a wallet that
will not debit, must not turn a finished piece of work into a failed
one. The tokens were spent either way, which is why the charge is
best-effort rather than conditional on the row.
"""

from __future__ import annotations

import logging
from typing import TYPE_CHECKING, Any

if TYPE_CHECKING:
    from apps.ai.models import LLMUsage
    from apps.ai.framework.models.usage import TokenLedger
    from apps.ai.framework.models.usage_scope import UsageScope

__all__ = ['UsageSettlement']

logger = logging.getLogger(__name__)


class UsageSettlement:
    def __init__(self, *, ledger: 'TokenLedger | None' = None) -> None:
        self._ledger = ledger

    def settle(
        self,
        *,
        scope: 'UsageScope | None',
        kind: str,
        provider: str,
        model: str,
        input_tokens: int,
        output_tokens: int,
        cached_input_tokens: int = 0,
        cache_creation_input_tokens: int = 0,
    ) -> 'LLMUsage | None':
        """Write the usage row and debit what it says.

        `scope=None` means the caller has nobody to bill, which is a
        real answer — an unattended call with no project — rather than
        an oversight. Returns the row, or `None` when nothing was
        recorded.

        Mirrors `TokenLedger.record`'s signature deliberately: this is
        that call plus the debit, and a caller moving from one to the
        other should not have to rearrange its arguments.
        """
        if scope is None:
            return None

        row = self._record(
            scope=scope,
            kind=kind,
            provider=provider,
            model=model,
            input_tokens=input_tokens,
            output_tokens=output_tokens,
            cached_input_tokens=cached_input_tokens,
            cache_creation_input_tokens=cache_creation_input_tokens,
        )
        if row is not None:
            self.charge(row, scope)
            self._tell(row, scope)
        return row

    # ── internals ──────────────────────────────────────────────────

    def _record(self, **fields: Any) -> 'LLMUsage | None':
        try:
            return self._get_ledger().record(**fields)
        except Exception:
            logger.exception(
                'settlement: could not record %s usage for %s',
                fields.get('kind'), fields.get('model'),
            )
            return None

    @staticmethod
    def _tell(row: 'LLMUsage', scope: 'UsageScope') -> None:
        """Hand the recorded row to whoever asked to hear of it. Never
        raises: the row and the charge stand whatever the caller does."""
        if scope.on_usage is None:
            return
        try:
            scope.on_usage(row)
        except Exception:
            logger.exception('settlement: could not pass on usage %s', row.pk)

    @staticmethod
    def charge(row: 'LLMUsage', scope: 'UsageScope') -> None:
        """Debit the row's own figure, from whoever the project
        belongs to.

        The ledger derives the payer from `project.organization`, so
        handing over the project is what routes it; `scope.user` is
        attribution and is nobody on the unattended paths.

        `credits_charged` is `None` when the model could not be
        resolved to a catalogue entry. The row still carries the tokens
        and the measured cost, but there is no rate to bill at, and
        inventing one would be worse than the gap — so it is logged
        loudly and left.
        """
        credits = getattr(row, 'credits_charged', None)
        if not credits:
            logger.warning(
                'settlement: %s tokens recorded under %r with no credit '
                'rate — nothing charged',
                (row.input_tokens or 0) + (row.output_tokens or 0),
                row.model,
            )
            return
        try:
            from apps.billing.services import AICreditMeterService

            overrun = AICreditMeterService().charge_with_spillover(
                scope.user, credits, project=scope.project,
            )
        except Exception:
            logger.exception(
                'settlement: could not charge %s credits', credits,
            )
            return
        if overrun:
            logger.info(
                'settlement: %s of %s credits went unfunded',
                overrun, credits,
            )

    def _get_ledger(self) -> 'TokenLedger':
        if self._ledger is None:
            from apps.ai.framework.models.usage import TokenLedger

            self._ledger = TokenLedger()
        return self._ledger
