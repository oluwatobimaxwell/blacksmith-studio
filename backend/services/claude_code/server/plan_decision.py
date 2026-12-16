"""`PlanDecision` — what the developer decided about the plan the agent presented with `ExitPlanMode`.

Approved, the call is allowed and the agent builds the plan in the same reply. Sent back with a note, it is refused
with the note, and the agent revises the plan and presents it again. A skip is a `Refusal`.
"""
from __future__ import annotations

from dataclasses import dataclass
from typing import Any

from services.claude_code.server.refusal import Refusal

__all__ = ['PlanDecision']


@dataclass(frozen=True)
class PlanDecision:
    is_approved: bool = False
    #: What to change, when the developer sent it back.
    note: str = ''

    SKIPPED = (
        'The developer did not decide on the plan. Change nothing: ask in your reply what they want, and wait for '
        'their next message.'
    )

    @classmethod
    def typed(cls, text: str, asked: dict[str, Any]) -> 'PlanDecision':
        """A message the developer wrote while the plan waited: what to change in it."""
        return cls(note=text.strip())

    @classmethod
    def parse(cls, payload: Any) -> 'PlanDecision | Refusal | None':
        """As `/run/answer` is sent it: `{"approve": true}`, `{"note": "…"}` or `{"skip": true}`."""
        if not isinstance(payload, dict):
            return None
        if payload.get('approve') is True:
            return cls(is_approved=True)
        if payload.get('skip') is True:
            return Refusal(cls.SKIPPED)
        note = payload.get('note')
        return cls.typed(note, {}) if isinstance(note, str) and note.strip() else None

    def result(self, asked: dict[str, Any]) -> Any:
        from claude_agent_sdk import PermissionResultAllow, PermissionResultDeny

        if self.is_approved:
            return PermissionResultAllow(updated_input=asked)
        return PermissionResultDeny(
            message=f'The developer wants changes before you build: {self.note}\nRevise the plan, then present it '
            'again with ExitPlanMode.',
        )

    def detail(self) -> dict[str, Any]:
        """As the `answered` event, and the trail, keep it."""
        return {'approved': True} if self.is_approved else {'note': self.note}
