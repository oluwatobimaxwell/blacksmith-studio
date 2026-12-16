"""`UsageRecorder` — writes one `LLMUsage` row per provider response.

Pulls the provider vendor + model id off the provider instance so
the runner doesn't have to thread them through every call site."""

from __future__ import annotations

from typing import TYPE_CHECKING

from apps.ai.models import LLMUsageKind

if TYPE_CHECKING:
    from apps.ai.models import AgentRun, Conversation, Message
    from apps.ai.framework.context import AgentContext
    from apps.ai.framework.models.providers.base import LLMProvider, ProviderResponse
    from apps.ai.framework.models.usage import TokenLedger


class UsageRecorder:
    def __init__(
        self,
        *,
        ledger: 'TokenLedger',
        provider: 'LLMProvider',
        ctx: 'AgentContext',
        conversation: 'Conversation',
        run: 'AgentRun',
    ) -> None:
        self._ledger = ledger
        self._provider = provider
        self._ctx = ctx
        self._conversation = conversation
        self._run = run

    def record(
        self, response: 'ProviderResponse', assistant_msg: 'Message',
    ) -> None:
        from apps.ai.framework.models.usage_scope import UsageScope

        self._ledger.record(
            scope=UsageScope(
                user=self._ctx.user,
                project=self._ctx.project,
                conversation=self._conversation,
                agent_run=self._run,
                message=assistant_msg,
            ),
            kind=LLMUsageKind.AGENT_TURN,
            provider=getattr(self._provider, 'vendor', '') or 'unknown',
            model=getattr(self._provider, 'model', '') or '',
            input_tokens=response.input_tokens,
            output_tokens=response.output_tokens,
            cached_input_tokens=response.cached_input_tokens,
            cache_creation_input_tokens=response.cache_creation_input_tokens,
        )
