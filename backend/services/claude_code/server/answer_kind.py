"""`AnswerKind` — what the developer's answer to a call that waits on them is: `QuestionAnswer` for `AskUserQuestion`,
`PlanDecision` for `ExitPlanMode`. Each reads its own answer from `/run/answer` and from a message written meanwhile."""
from __future__ import annotations

from typing import Any, Protocol

from services.claude_code.server.answer import Answer

__all__ = ['AnswerKind']


class AnswerKind(Protocol):
    def parse(self, payload: Any) -> Answer | None: ...

    def typed(self, text: str, asked: dict[str, Any]) -> Answer: ...
