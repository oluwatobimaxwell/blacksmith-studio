"""What one run produced."""
from __future__ import annotations

from typing import Any

__all__ = ['INTERRUPTED', 'MAX_TURNS', 'Outcome']

#: The values `Outcome.stopped` takes: out of turns, or stopped by the developer. Named rather than
#: spelled inline, because it is a wire value: the sidecar writes it and
#: the client reads it, and a typo on either side is a branch that
#: silently never runs.
MAX_TURNS = 'max_turns'
INTERRUPTED = 'interrupted'


class Outcome:
    __slots__ = ('text', 'structured', 'usage', 'cost_usd', 'stopped', 'session_id')

    def __init__(
        self,
        *,
        text: str = '',
        structured: Any = None,
        usage: list[dict[str, Any]] | None = None,
        cost_usd: float | None = None,
        stopped: str | None = None,
        session_id: str | None = None,
    ) -> None:
        self.text = text
        #: Present only when the caller supplied a schema. The CLI
        #: validates against it, so this is either the right shape or
        #: absent — never half-parsed.
        self.structured = structured
        #: What the run consumed, one entry per model that did any of
        #: it. A run is not one model — the main one reads the change
        #: and cheaper ones answer subagent calls, at different rates,
        #: so a single total is billed wrong whichever name it carries.
        #: This process is the only one that can see any of it.
        self.usage = usage or []
        #: What the SDK says it cost, in dollars. Carried alongside the
        #: tokens rather than derived from them: the caller prices
        #: tokens against its own catalogue, and the two disagreeing is
        #: worth being able to see.
        self.cost_usd = cost_usd
        #: Why the run ended before the agent was finished, or `None`
        #: when it finished. `max_turns` is the one that happens: the
        #: agent was still working when it ran out of budget.
        #:
        #: The run is still reported `ok` and still carries its bill.
        #: It is not a fault of this service, it produced real output,
        #: and it cost real money — a caller that is handed nothing
        #: cannot meter it, which is how a run that spent a dollar
        #: goes unbilled.
        self.stopped = stopped
        #: The CLI's session, for carrying the run on (`WrapUp`). Not sent: it is this process's to use.
        self.session_id = session_id

    def then(self, after: 'Outcome') -> 'Outcome':
        """This run carried on by `after` in the same session: its answer, both bills, and stopped only if the
        carrying on did not answer either."""
        return Outcome(
            text=after.text or self.text,
            structured=after.structured,
            usage=self.usage + after.usage,
            cost_usd=None if self.cost_usd is None and after.cost_usd is None else (self.cost_usd or 0) + (after.cost_usd or 0),
            stopped=None if after.structured is not None else self.stopped,
            session_id=after.session_id or self.session_id,
        )

    def as_dict(self) -> dict[str, Any]:
        return {
            'text': self.text,
            'structured': self.structured,
            'usage': self.usage,
            'cost_usd': self.cost_usd,
            'stopped': self.stopped,
        }
