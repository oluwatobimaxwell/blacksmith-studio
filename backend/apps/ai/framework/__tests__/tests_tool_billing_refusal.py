"""A tool billing says no to hands the agent the app's own sentence to
pass on, on every surface that runs tools."""

from __future__ import annotations

from typing import Any

from django.test import TestCase

from apps.billing.exceptions import QuotaCheckResult, QuotaExceeded, WorkspaceExpired

from apps.ai.framework.context import AgentContext
from apps.ai.framework.runner.tool_dispatcher import ToolDispatcher
from apps.ai.framework.tool import Tool


class _Refused(Tool):
    name = 'start_meeting'
    description = 'Start a meeting.'
    input_schema: dict[str, Any] = {'type': 'object', 'properties': {}}

    def __init__(self, exc: Exception) -> None:
        self.exc = exc

    def handle(self, ctx: AgentContext, **kwargs: Any) -> Any:
        raise self.exc


ENDED = WorkspaceExpired(plan_slug='plus')


class ToolBillingRefusalTests(TestCase):
    def test_should_turn_an_ended_trial_into_something_to_say(self) -> None:
        result = _Refused(ENDED).run(AgentContext(user=None, project=None))

        self.assertEqual(result['ok'], False)
        self.assertEqual(result['reason'], 'trial_ended')
        self.assertIn('Your trial has ended', result['message'])

    def test_should_name_a_limit_as_a_limit(self) -> None:
        exc = QuotaExceeded(QuotaCheckResult(
            allowed=False, metric='live_previews', current=1, limit=1, plan_slug='plus',
        ))

        self.assertEqual(_Refused(exc).run(AgentContext(user=None, project=None))['reason'], 'quota_exceeded')

    def test_should_give_the_chat_agent_a_result_rather_than_an_error(self) -> None:
        dispatcher = ToolDispatcher([_Refused(ENDED)], AgentContext(user=None, project=None))

        [result] = dispatcher.dispatch([{'type': 'tool_use', 'id': 't1', 'name': 'start_meeting', 'input': {}}])

        self.assertNotIn('is_error', result)
        self.assertIn('Your trial has ended', result['content'])
