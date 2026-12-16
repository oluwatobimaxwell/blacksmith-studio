"""`QuestionGate` — the SDK's `can_use_tool`: what Claude Code asks the host before a tool call it may not make alone.

Calls the run's mode allows never come here; they are approved before. `AskUserQuestion` always does, under any
permission mode but `dontAsk`, because it needs a person: in a session it waits for the developer's answer and goes on
with it; a run with nobody to ask refuses it. While the agent plans (`/plan`), `ExitPlanMode` waits on the developer's
decision the same way, and what plan mode holds back is decided by `PlanningRules`. Everything else that reaches the
gate is refused, as `dontAsk` refused it, so what a mode may do is unchanged.
"""
from __future__ import annotations

import warnings
from typing import Any, Callable

from services.claude_code.server.answer import Answer
from services.claude_code.server.answer_kind import AnswerKind
from services.claude_code.server.card_tools import ASK_TOOL, PLAN_TOOL
from services.claude_code.server.events import ANSWERED, AgentEvent
from services.claude_code.server.open_questions import OpenQuestions
from services.claude_code.server.plan_decision import PlanDecision
from services.claude_code.server.plan_mode import PlanMode
from services.claude_code.server.planning_rules import PlanningRules
from services.claude_code.server.question_answer import QuestionAnswer
from services.claude_code.server.refusal import Refusal

__all__ = ['QuestionGate']

#: Allowed tools are approved before the gate, which is the point: the SDK warns of it on every run.
warnings.filterwarnings('ignore', message='can_use_tool will not be invoked for')


class QuestionGate:
    NO_ONE = 'No one is here to answer. Decide, and say what you chose and why.'
    NO_PLAN = 'Plan mode is not used here. Go on with the work, or ask with AskUserQuestion.'

    def __init__(
        self,
        questions: OpenQuestions | None,
        emit: Callable[[AgentEvent], None],
        *,
        plan: PlanMode | None = None,
        planning: PlanningRules | None = None,
    ) -> None:
        self._questions = questions
        self._emit = emit
        self._plan = plan
        self._planning = planning or PlanningRules(plan)

    async def __call__(self, tool_name: str, tool_input: dict[str, Any], context: Any) -> Any:
        from claude_agent_sdk import PermissionResultDeny

        if tool_name == ASK_TOOL:
            if self._questions is None:
                return self._refused(self.NO_ONE, context)
            return (await self._wait(QuestionAnswer, tool_input, context)).result(tool_input)
        if tool_name == PLAN_TOOL:
            if self._questions is None or self._plan is None or not self._planning.is_planning:
                return self._refused(self.NO_PLAN, context)
            decision = await self._wait(PlanDecision, tool_input, context)
            if isinstance(decision, PlanDecision) and decision.is_approved:
                self._plan.leave_soon()
            return decision.result(tool_input)
        if self._planning.is_planning:
            return self._planning.decide(tool_name, tool_input)
        return PermissionResultDeny(message=self.not_allowed(tool_name))

    @staticmethod
    def not_allowed(tool_name: str) -> str:
        return (
            f'Permission to use {tool_name} has been denied: it is not among the tools of this run. Use the tools you '
            'have, in reasonable ways.'
        )

    def _refused(self, message: str, context: Any) -> Any:
        """A question or a plan refused before anyone was asked: settled at once, so its card waits on nothing."""
        refusal = Refusal(message)
        self._emit(AgentEvent(ANSWERED, id=getattr(context, 'tool_use_id', None) or '', **refusal.detail()))
        return refusal.result({})

    async def _wait(self, kind: AnswerKind, tool_input: dict[str, Any], context: Any) -> Answer:
        """The call held until the developer settles it, and what they said announced."""
        assert self._questions is not None
        question_id = getattr(context, 'tool_use_id', None) or ''
        answer = await self._questions.ask(question_id, tool_input, kind)
        self._emit(AgentEvent(ANSWERED, id=question_id, **answer.detail()))
        return answer
