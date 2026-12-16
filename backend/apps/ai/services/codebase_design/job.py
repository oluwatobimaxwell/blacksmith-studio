"""`CodebaseDesignJob` — draw the view, and get it past the sandbox.

One retry, with the validator's reason in the prompt. A refused
document is the model not knowing a rule, and the rule is the one
thing worth a second run for; a third would be paying to guess.
"""

from __future__ import annotations

import logging
from typing import TYPE_CHECKING

from services.developer.claude_code.prompts import DesignPrompt
from services.developer.spend import Spend

from apps.ai.services.codebase_design.result import DesignResult
from apps.ai.services.codebase_design.thread import CodebaseDesignThread

if TYPE_CHECKING:
    from services.developer import ProjectSandboxDev

__all__ = ['CodebaseDesignJob']

logger = logging.getLogger(__name__)

MAX_ATTEMPTS = 2


class CodebaseDesignJob:
    def __init__(
        self,
        developer: 'ProjectSandboxDev',
        thread: CodebaseDesignThread,
        *,
        brief: str,
        sprint_id: str = '',
        task_id: str = '',
        revises: str = '',
    ) -> None:
        self._developer = developer
        self._thread = thread
        self._brief = brief
        self._sprint_id = sprint_id
        self._task_id = task_id
        self._revises = revises

    def run(self) -> bool:
        """Whether a view was posted. The thread is what the reader is
        looking at, and it always ends saying something."""
        reason = ''
        for attempt in range(1, MAX_ATTEMPTS + 1):
            design = self._draw(reason)
            if design is None:
                self._thread.close(None)
                return False
            verdict = self._thread.close_with_canvas(
                design,
                sprint_id=self._sprint_id,
                task_id=self._task_id,
                revises=self._revises,
            )
            if verdict.is_valid:
                return True
            logger.warning(
                'codebase design: attempt %s refused — %s',
                attempt, verdict.message,
            )
            reason = verdict.message
        self._thread.close(self._thread.refused)
        return False

    def _draw(self, retry_reason: str) -> DesignResult | None:
        done = self._thread.follow(self._developer.watch(
            DesignPrompt.build(self._brief, retry_reason=retry_reason),
            schema=DesignResult.model_json_schema(),
            kind=Spend.DESIGN,
        ))
        return DesignResult.of(done.get('structured')) if done else None
