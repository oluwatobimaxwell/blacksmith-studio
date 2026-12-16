"""End-to-end runner → wallet integration.

Proves the full wire (`AgentRunner.execute` → `model.metered_turn`
→ consumer) actually debits credits. The unit tests in
`tests_ai_model_meter` exercise `metered_turn` directly with a stub
provider — they pass even if the runner stopped calling
`metered_turn(user=...)` entirely. These tests close that loop.
"""

from __future__ import annotations

from typing import Any

from django.test import TestCase, override_settings

from apps.billing.__tests__.factories import make_user
from apps.billing.enums import PeriodKind, UsageMetric
from apps.billing.services import BillingSubjectService
from apps.billing.services.usage.usage_repo import UsageRepo
from apps.projects.models import Project

from studio.agent import StudioAgent
from apps.ai.models import (
    AgentRun,
    Conversation,
    ConversationKind,
    ConversationParticipant,
    ParticipantRole,
)
from apps.ai.framework.context import AgentContext
from apps.ai.framework.models.providers.base import LLMProvider, ProviderResponse
from apps.ai.framework.runner import AgentRunner


class _StubLLM(LLMProvider):
    """Returns one canned `ProviderResponse` for any `generate(...)`."""

    vendor = 'stub'

    def __init__(self, response: ProviderResponse) -> None:
        self._model = 'stub'
        self._response = response

    def generate(self, **_kwargs: Any) -> ProviderResponse:
        return self._response


def _scaffold(user):
    project = Project.objects.create(
        user=user, name='Lendkit', archetype='startup-senior',
        specialization='fullstack', setup_path='new',
    )
    conversation = Conversation.objects.create(
        kind=ConversationKind.ONE_TO_ONE, project=project, title='With Adaeze',
    )
    ConversationParticipant.objects.create(
        conversation=conversation, user=user,
        role_in_convo=ParticipantRole.OWNER,
    )
    ConversationParticipant.objects.create(
        conversation=conversation, agent_slug='agent',
    )
    run = AgentRun.objects.create(conversation=conversation, agent_slug='agent')
    return project, conversation, run


def _read_counter(subject, period_kind: str) -> int:
    return UsageRepo().current(
        subject, UsageMetric.AI_CREDITS, period_kind=period_kind,
    )


def _run_turn(user, response: ProviderResponse) -> None:
    project, conversation, run = _scaffold(user)
    ctx = AgentContext(
        user=user, project=project, conversation=conversation, run=run,
    )
    AgentRunner(StudioAgent(), ctx, provider=_StubLLM(response)).execute(
        [{'type': 'text', 'text': 'hi'}],
    )


@override_settings(BILLING_ENABLED=True)
class RunnerCreditDebitTests(TestCase):
    def setUp(self) -> None:
        from apps.billing.__tests__.factories import upgrade_subject_to_plan
        self.user = make_user(email='runner@x.io')
        self.subject = BillingSubjectService().for_user_subject(self.user)
        # Trial has monthly_credits=0 — bump to Basic so the monthly
        # bundle has room for a chat turn to debit against.
        upgrade_subject_to_plan(self.subject, 'plus')

    def test_chat_turn_increments_monthly_counter(self) -> None:
        # Sonnet rates 0.3/1.5: ceil(500/1000 * 0.3 + 300/1000 * 1.5)
        #   = ceil(0.15 + 0.45) = 1
        _run_turn(self.user, ProviderResponse(
            content_blocks=[{'type': 'text', 'text': 'ok'}],
            stop_reason='end_turn',
            input_tokens=500, output_tokens=300,
        ))

        # v2 dropped daily counters — only the monthly bundle accrues.
        self.assertEqual(_read_counter(self.subject, PeriodKind.MONTH), 1)

    def test_chat_turn_charge_scales_with_token_usage(self) -> None:
        # 5k in / 5k out → ceil(5 * 0.3 + 5 * 1.5) = ceil(9.0) = 9
        _run_turn(self.user, ProviderResponse(
            content_blocks=[{'type': 'text', 'text': 'long answer'}],
            stop_reason='end_turn',
            input_tokens=5000, output_tokens=5000,
        ))

        self.assertEqual(_read_counter(self.subject, PeriodKind.MONTH), 9)


@override_settings(BILLING_ENABLED=False)
class RunnerWithBillingDisabledTests(TestCase):
    def test_no_debit_when_billing_disabled(self) -> None:
        user = make_user(email='nobill@x.io')
        subject = BillingSubjectService().for_user_subject(user)

        _run_turn(user, ProviderResponse(
            content_blocks=[{'type': 'text', 'text': 'ok'}],
            stop_reason='end_turn',
            input_tokens=500, output_tokens=300,
        ))

        self.assertEqual(_read_counter(subject, PeriodKind.MONTH), 0)
