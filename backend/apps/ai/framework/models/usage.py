"""`TokenLedger` — the single seam for LLM usage writes & reads.

Every `provider.generate(...)` we make lands here. Other code never
touches `LLMUsage.objects.*` directly — it routes through
`ledger.record(...)`. One place to add cost logging, test stubs,
or audit hooks later without rewriting call sites.

Lives in the model package because recording is intrinsic to "the
model was used N tokens." The Django ORM row (`LLMUsage`) stays in
`apps.ai.models` — only the writer/reader moved.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import TYPE_CHECKING

from django.db.models import Sum

from apps.ai.models import LLMUsage, LLMUsageKind
from apps.ai.framework.models.usage_scope import UsageScope

if TYPE_CHECKING:
    from apps.projects.models import Project
    from apps.users.models import CustomUser

    from apps.ai.models import Conversation
    from apps.ai.framework.models.provider_cost import ProviderCostCalculator


@dataclass(frozen=True)
class TokenTotals:
    """Aggregate snapshot of LLM token usage over some slice."""
    input_tokens: int = 0
    output_tokens: int = 0
    by_model: dict[str, tuple[int, int]] = field(default_factory=dict)
    by_kind: dict[str, tuple[int, int]] = field(default_factory=dict)

    @property
    def total_tokens(self) -> int:
        return self.input_tokens + self.output_tokens


class TokenLedger:
    """Write-side + read-side for `LLMUsage`. Stateless — instances
    are interchangeable, so it's safe to construct freely (services
    keep one for clarity)."""

    def __init__(
        self,
        cost_calculator: 'ProviderCostCalculator | None' = None,
    ) -> None:
        from apps.ai.framework.models.provider_cost import ProviderCostCalculator

        self._cost = cost_calculator or ProviderCostCalculator()

    def record(
        self,
        *,
        scope: UsageScope,
        kind: LLMUsageKind | str,
        provider: str,
        model: str,
        input_tokens: int,
        output_tokens: int,
        cached_input_tokens: int = 0,
        cache_creation_input_tokens: int = 0,
    ) -> LLMUsage:
        cost_micros = self._cost.chat_cost_micros(
            provider=provider,
            model=model,
            input_tokens=input_tokens,
            output_tokens=output_tokens,
            cached_input_tokens=cached_input_tokens,
            cache_creation_input_tokens=cache_creation_input_tokens,
        )
        return LLMUsage.objects.create(
            provider=provider,
            model=model,
            kind=kind,
            input_tokens=max(0, input_tokens),
            output_tokens=max(0, output_tokens),
            cached_input_tokens=max(0, cached_input_tokens),
            cache_creation_input_tokens=max(0, cache_creation_input_tokens),
            provider_cost_usd_micros=cost_micros,
            credits_charged=self._chat_credits(
                model, input_tokens, output_tokens,
                cached_input_tokens, cache_creation_input_tokens,
            ),
            user=scope.user,
            organization=self._org_for(scope),
            project=scope.project,
            conversation=scope.conversation,
            agent_run=scope.agent_run,
            message=scope.message,
            app_id=scope.app_version.app_id if scope.app_version else None,
            app_version=scope.app_version,
            app_installation=scope.app_installation,
        )

    def record_embedding(
        self,
        *,
        scope: UsageScope,
        provider: str,
        model: str,
        input_tokens: int,
        provider_cost_usd_micros: int = 0,
    ) -> LLMUsage:
        """One embedding-call row.

        Cost is supplied by the caller — the embedding provider knows
        its own token shape (real tokens vs. character counts on local
        models like FastEmbed) and can compute cost more accurately
        than a central calculator. Defaults to 0 when not provided,
        which is correct for the only registered provider today
        (FastEmbed runs locally, $0 cost).
        """
        return LLMUsage.objects.create(
            provider=provider,
            model=model,
            kind=LLMUsageKind.EMBEDDING,
            input_tokens=max(0, input_tokens),
            provider_cost_usd_micros=max(0, provider_cost_usd_micros),
            credits_charged=self._chat_credits(model, input_tokens, 0, 0, 0),
            user=scope.user,
            organization=self._org_for(scope),
            project=scope.project,
            conversation=scope.conversation,
            agent_run=scope.agent_run,
            message=scope.message,
        )

    def record_voice(
        self,
        *,
        scope: UsageScope,
        provider: str,
        model: str,
        duration_seconds: int = 0,
        audio_input_tokens: int = 0,
        audio_output_tokens: int = 0,
        text_input_tokens: int = 0,
        text_output_tokens: int = 0,
    ) -> LLMUsage:
        """One voice-settlement row. Audio + text token counts roll
        into `input_tokens` / `output_tokens` so existing token-total
        queries still aggregate correctly; the per-channel breakdown
        stays on `provider_cost_usd_micros` (already weighted)."""
        cost_micros = self._cost.voice_cost_micros(
            provider=provider,
            model=model,
            audio_input_tokens=audio_input_tokens,
            audio_output_tokens=audio_output_tokens,
            text_input_tokens=text_input_tokens,
            text_output_tokens=text_output_tokens,
            duration_seconds=duration_seconds,
        )
        return LLMUsage.objects.create(
            provider=provider,
            model=model,
            kind=LLMUsageKind.VOICE_SETTLEMENT,
            input_tokens=max(0, audio_input_tokens + text_input_tokens),
            output_tokens=max(0, audio_output_tokens + text_output_tokens),
            provider_cost_usd_micros=cost_micros,
            credits_charged=self._voice_credits(
                model, duration_seconds,
                audio_input_tokens, audio_output_tokens,
                text_input_tokens, text_output_tokens,
            ),
            user=scope.user,
            organization=self._org_for(scope),
            project=scope.project,
            conversation=scope.conversation,
            agent_run=scope.agent_run,
            message=scope.message,
        )

    # ── register helpers ──────────────────────────────────────────────

    @staticmethod
    def _org_for(scope: UsageScope):
        """The paying org for this row, in order of confidence: the
        scope's explicit org, then the project's org, then the
        conversation's project's org, then the caller's own workspace.
        The conversation fallback attributes project-less calls (voice
        settlements, embeddings run inside a call/thread) to the org
        that owns the thread.

        The last step is the one that keeps the ledger honest. A turn
        with no project still charges someone: the meter resolves the
        payer through `BillingSubjectService.for_project`, which falls
        back to the caller's personal org. Stopping at the project
        left those rows with `organization=None`, so the wallet was
        debited while the usage page — which filters on this column or
        the project's — showed the spend against no org at all.

        None when nothing reveals a payer, which is the honest answer
        for an unbilled call: `metered_turn` skips charging entirely
        when there is no user."""
        if scope.organization is not None:
            return scope.organization
        project = scope.project or getattr(scope.conversation, 'project', None)
        if project is not None:
            return getattr(project, 'organization', None)
        # A thread on a workspace rather than a project, such as a hiring
        # team's, is paid for by that workspace.
        conversation_org = getattr(scope.conversation, 'organization', None)
        if conversation_org is not None:
            return conversation_org

        from apps.billing.services import BillingSubjectService
        return BillingSubjectService().payer_org_for(scope.user, None)

    @staticmethod
    def _chat_credits(
        model_id: str,
        input_tokens: int,
        output_tokens: int,
        cached_input_tokens: int,
        cache_creation_input_tokens: int,
    ) -> int | None:
        """Credits this chat/embedding call maps to under the model's
        own formula (the same one that debits the wallet). Returns None
        when the model can't be resolved — the row still records tokens
        and COGS, just without the credit figure."""
        try:
            from apps.ai.framework.models import get_model
            from apps.ai.framework.models.base import ChatUsage

            return get_model(model_id).credits_for_chat(ChatUsage(
                input_tokens=max(0, input_tokens),
                output_tokens=max(0, output_tokens),
                cached_input_tokens=max(0, cached_input_tokens),
                cache_creation_input_tokens=max(0, cache_creation_input_tokens),
            ))
        except Exception:
            return None

    @staticmethod
    def _voice_credits(
        model_id: str,
        duration_seconds: int,
        audio_input_tokens: int,
        audio_output_tokens: int,
        text_input_tokens: int,
        text_output_tokens: int,
    ) -> int | None:
        try:
            from apps.ai.framework.models import get_model
            from apps.ai.framework.models.base import VoiceUsage

            return get_model(model_id).credits_for_voice(VoiceUsage(
                duration_seconds=max(0, duration_seconds),
                audio_input_tokens=max(0, audio_input_tokens),
                audio_output_tokens=max(0, audio_output_tokens),
                text_input_tokens=max(0, text_input_tokens),
                text_output_tokens=max(0, text_output_tokens),
            ))
        except Exception:
            return None

    def totals_for_conversation(
        self, conversation: 'Conversation',
    ) -> TokenTotals:
        return self._totals(LLMUsage.objects.filter(conversation=conversation))

    def totals_for_user(
        self,
        user: 'CustomUser',
        *,
        since=None,
    ) -> TokenTotals:
        qs = LLMUsage.objects.filter(user=user)
        if since is not None:
            qs = qs.filter(created_at__gte=since)
        return self._totals(qs)

    def totals_for_project(self, project: 'Project') -> TokenTotals:
        return self._totals(LLMUsage.objects.filter(project=project))

    @staticmethod
    def _totals(qs) -> TokenTotals:
        agg = qs.aggregate(
            inp=Sum('input_tokens'), out=Sum('output_tokens'),
        )
        by_model: dict[str, tuple[int, int]] = {}
        for row in qs.values('model').annotate(
            inp=Sum('input_tokens'), out=Sum('output_tokens'),
        ):
            by_model[row['model']] = (row['inp'] or 0, row['out'] or 0)
        by_kind: dict[str, tuple[int, int]] = {}
        for row in qs.values('kind').annotate(
            inp=Sum('input_tokens'), out=Sum('output_tokens'),
        ):
            by_kind[row['kind']] = (row['inp'] or 0, row['out'] or 0)
        return TokenTotals(
            input_tokens=agg['inp'] or 0,
            output_tokens=agg['out'] or 0,
            by_model=by_model,
            by_kind=by_kind,
        )
