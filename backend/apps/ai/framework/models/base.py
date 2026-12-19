"""`AIModel` + capability profiles.

A model declares a `chat` profile, a `realtime` profile, or both.
Surfaces feed *usage data* (`ChatUsage` / `VoiceUsage`); the model
translates to credits via `_credits_for_chat` / `_credits_for_voice`.
Changing the credit formula touches only those two methods plus
the profile rate fields — runner / catalog / callers stay put.
"""

from __future__ import annotations

import logging
import math
from contextlib import contextmanager
from dataclasses import dataclass
from typing import TYPE_CHECKING, Any, Callable, Iterator

from utils.pricing import whole_credits

from apps.ai.framework.models.providers.base import LLMProvider, ProviderResponse

if TYPE_CHECKING:
    from apps.users.models import CustomUser

    from apps.ai.models import LLMUsageKind
    from apps.ai.framework.models.providers.anthropic_files import AnthropicFileStore
    from apps.ai.framework.models.providers.realtime_base import RealtimeProvider, RealtimeSession
    from apps.ai.framework.models.usage import TokenLedger
    from apps.ai.framework.models.usage_scope import UsageScope


logger = logging.getLogger(__name__)


class ModelDoesNotSupport(Exception):
    """Raised when a capability method is called on a model without
    the corresponding profile."""


#: The hard ceiling on `max_output_tokens` for as long as we generate
#: without streaming.
#:
#: Every provider here calls `messages.create(...)` rather than
#: `messages.stream(...)`, and the Anthropic SDK refuses a
#: non-streaming request whose `max_tokens` it estimates could run past
#: ten minutes — a client-side `ValueError`, raised before any HTTP
#: call, which would break every turn instantly rather than degrading.
#:
#: The SDK's own arithmetic, from `_calculate_nonstreaming_timeout`:
#: it budgets an hour for a full 128K response, and refuses anything
#: it projects past its ten-minute default. So the bound is
#: `3600 * max_tokens / 128_000 > 600`, i.e. `max_tokens > 21_333`.
#:
#: Note this is only reachable when no explicit `timeout` is passed —
#: supplying one skips the guard entirely, which makes it easy to
#: "measure" a much higher ceiling that the real call path never gets.
#: The SDK also keeps a per-model override table
#: (`MODEL_NONSTREAMING_TOKENS`) that pins some Opus 4 snapshots to
#: 8192; none of this catalog's models appear in it today, so a model
#: added later should be checked against that table too.
#:
#: The models themselves are nowhere near this — Sonnet 4.6 and Opus
#: 4.7 top out at 128K output, Haiku 4.5 at 64K — so the transport,
#: not the model, is what bounds us. Streaming is the unlock if a
#: canvas ever needs more than this allows.
NON_STREAMING_MAX_TOKENS_CEILING: int = 21_333


@dataclass(frozen=True)
class ChatProfile:
    context_window: int
    credits_per_kilo_input: float = 0.0
    credits_per_kilo_output: float = 0.0
    # Provider-side USD cost per 1K tokens — used to compute
    # `LLMUsage.provider_cost_usd_micros` for margin-watch queries.
    # Cached input tokens (Anthropic prompt caching) bill at a fraction
    # of full input rate; defaults to 10% of input rate when zero.
    usd_per_kilo_input: float = 0.0
    usd_per_kilo_output: float = 0.0
    usd_per_kilo_cached_input: float = 0.0
    # Credit-side cache rates. Zero means derive: reads at 10% of the
    # input rate, creation at the full input rate — the same shape the
    # USD side prices at. An explicit value wins, for a model whose
    # vendor discounts differently. Cache tokens used to earn no
    # credits at all, which on agentic runs — where cache reads are
    # most of the input — gave away the dominant token class free.
    credits_per_kilo_cached_input: float = 0.0
    credits_per_kilo_cache_creation_input: float = 0.0
    supports_tools: bool = True
    supports_vision: bool = False
    # Ceiling for one response, not a target — nothing is billed for
    # headroom the model doesn't use. It has to clear the whole
    # response, and on a reasoning model the thinking block comes
    # first: a budget that runs out mid-thought returns
    # `stop_reason='max_tokens'` and no tool call at all, which reads
    # to every caller as "the model chose not to act". Sprint planning
    # sat broken on exactly that, at 2048, spending ~3.8k on thinking
    # before it would have named the tool.
    #
    # 16_000 rather than 8192 so an agent can draw a substantial canvas
    # and still have room to say something about it in the same turn —
    # at 8192 a rich interface truncated mid-document, and the model
    # was told it had 60_000 characters it could not physically emit.
    # Kept a clear margin under `NON_STREAMING_MAX_TOKENS_CEILING`
    # (21_333): the SDK's guard is a cliff rather than a slope, and
    # sitting just under it would break outright the first time that
    # heuristic tightened.
    max_output_tokens: int = 16_000

    @property
    def cached_input_credit_rate(self) -> float:
        return (
            self.credits_per_kilo_cached_input
            or 0.1 * self.credits_per_kilo_input
        )

    @property
    def cache_creation_credit_rate(self) -> float:
        return (
            self.credits_per_kilo_cache_creation_input
            or self.credits_per_kilo_input
        )


@dataclass(frozen=True)
class RealtimeProfile:
    default_voice: str
    credits_per_minute: int
    audio_credits_per_kilo_input: float = 0.0
    audio_credits_per_kilo_output: float = 0.0
    text_credits_per_kilo_input: float = 0.0
    text_credits_per_kilo_output: float = 0.0
    usd_per_kilo_audio_input: float = 0.0
    usd_per_kilo_audio_output: float = 0.0
    usd_per_kilo_text_input: float = 0.0
    usd_per_kilo_text_output: float = 0.0
    # Used only when a settlement arrives with no token data (lost
    # event, finalize before any `response.done`). Anchored to the
    # measured per-minute cost on the mini variant.
    usd_per_minute_fallback: float = 0.0


@dataclass(frozen=True)
class ChatUsage:
    input_tokens: int = 0
    output_tokens: int = 0
    cached_input_tokens: int = 0
    cache_creation_input_tokens: int = 0


@dataclass(frozen=True)
class VoiceUsage:
    duration_seconds: int = 0
    audio_input_tokens: int = 0
    audio_output_tokens: int = 0
    text_input_tokens: int = 0
    text_output_tokens: int = 0


class _ChatTurnAccumulator:
    """Folds a turn's charge as the SUM OF PER-CALL credits — the same
    per-call, rounded-up figure the usage ledger records for each
    `generate`. Charging this sum (rather than re-rounding the turn's
    summed tokens once) keeps the wallet statement reconciled with the
    usage page: a turn's wallet debit equals the sum of its LLMUsage
    rows. Token totals are kept only for the overrun log line."""

    def __init__(self) -> None:
        self.credits: int = 0
        self.input_tokens: int = 0
        self.output_tokens: int = 0

    def add(self, credits: int, *, input_tokens: int, output_tokens: int) -> None:
        self.credits += max(0, credits)
        self.input_tokens += max(0, input_tokens)
        self.output_tokens += max(0, output_tokens)


def warn_if_truncated(response: ProviderResponse, model_id: str) -> None:
    """A response that ran out of budget is a broken one.

    Every tool loop breaks on `stop_reason != 'tool_use'`, so a
    truncated turn is indistinguishable from a finished one at the call
    site — the run just quietly produces nothing. Saying it here means
    it is said once, for every caller, instead of being rediscovered
    from a job that silently stopped working.
    """
    if response.stop_reason == 'max_tokens':
        logger.warning(
            'ai_model: %s hit its output ceiling after %s tokens — the '
            'response is truncated and any tool call it was building is '
            'gone. Raise `max_output_tokens` on its ChatProfile.',
            model_id, response.output_tokens,
        )


class _MeteringProvider(LLMProvider):
    """Transparent `LLMProvider` wrapper that folds each `generate(...)`
    into the turn's credit total using the parent `AIModel`'s per-call
    credit formula — the same one the usage ledger records with — so the
    wallet charge reconciles with the usage page."""

    def __init__(
        self,
        real: LLMProvider,
        accumulator: '_ChatTurnAccumulator',
        credits_for_chat: 'Callable[[ChatUsage], int]',
        default_max_tokens: int,
    ) -> None:
        super().__init__(ledger=None)
        self._real = real
        self._acc = accumulator
        self._credits_for_chat = credits_for_chat
        self._default_max_tokens = default_max_tokens
        self.vendor = getattr(real, 'vendor', '')
        self._model = getattr(real, 'model', '')
        self.carries_media_blocks = getattr(real, 'carries_media_blocks', True)

    def file_store(self) -> 'AnthropicFileStore | None':
        """The wrapped provider's: a file id from another vendor's store fails every turn of the conversation."""
        return self._real.file_store()

    def generate(self, **kwargs: Any) -> ProviderResponse:  # type: ignore[override]
        # Tool loops call this wrapper, not `AIModel.generate`, so the
        # model's own ceiling has to be applied here or it never is.
        kwargs.setdefault('max_tokens', self._default_max_tokens)
        response = self._real.generate(**kwargs)
        warn_if_truncated(response, self._model)
        self._acc.add(
            self._credits_for_chat(ChatUsage(
                input_tokens=response.input_tokens,
                output_tokens=response.output_tokens,
                cached_input_tokens=response.cached_input_tokens,
                cache_creation_input_tokens=response.cache_creation_input_tokens,
            )),
            input_tokens=response.input_tokens,
            output_tokens=response.output_tokens,
        )
        return response


@dataclass(frozen=True)
class AIModel:
    id: str
    display_name: str
    vendor: str
    chat: ChatProfile | None = None
    realtime: RealtimeProfile | None = None

    # ── chat ──────────────────────────────────────────────────────────

    def provider(
        self, *, ledger: 'TokenLedger | None' = None,
    ) -> 'LLMProvider':
        self._require_chat()
        from apps.ai.framework.models.providers import get_llm_provider_class

        return get_llm_provider_class(self.vendor)(model=self.id, ledger=ledger)

    @contextmanager
    def metered_turn(
        self,
        *,
        user: 'CustomUser | None' = None,
        ledger: 'TokenLedger | None' = None,
        provider: 'LLMProvider | None' = None,
        project=None,
        organization=None,
    ) -> 'Iterator[LLMProvider]':
        """Bookend a user turn with precheck + a charge for whatever
        tokens were consumed.

        The yielded provider is a metering wrapper; tokens from every
        `generate(...)` inside the block fold into one charge on exit.
        The charge runs even if the block raises partway through: those
        provider calls already cost real money, so a turn that failed
        mid-tool-loop must still remit credits for the tokens it burned.
        Only turns that consume zero tokens (an error before the first
        `generate`) end up charging nothing. `user=None` makes the block
        a passthrough. `organization` pays when given, for a turn on a
        workspace rather than a project, such as a hiring thread.
        """
        self._require_chat()
        if self._has_payer(user, project):
            self._precheck_chat(user, project, organization)
        if provider is None:
            provider = self.provider(ledger=ledger)
        accumulator = _ChatTurnAccumulator()
        try:
            yield _MeteringProvider(
                provider, accumulator, self._credits_for_chat,
                self._resolve_max_tokens(None),
            )
        finally:
            if self._has_payer(user, project):
                # Best-effort: the charge drains with spillover and never
                # raises, but guard anyway so a billing hiccup in the
                # `finally` can never mask the block's real error.
                try:
                    self._charge_chat_credits(
                        user, accumulator.credits, accumulator, project, organization,
                    )
                except Exception:
                    logger.exception(
                        'ai_model: post-turn charge failed for user %s '
                        '(model=%s)', user.pk, self.id,
                    )

    def generate(
        self,
        *,
        system: str,
        messages: list[dict[str, Any]],
        tools: list[dict[str, Any]],
        max_tokens: int | None = None,
        tool_choice: dict[str, Any] | None = None,
        usage_scope: 'UsageScope | None' = None,
        usage_kind: Any = None,
        ledger: 'TokenLedger | None' = None,
        user: 'CustomUser | None' = None,
        project=None,
        reasoning: bool = True,
    ) -> 'ProviderResponse':
        """Single-shot metered call. Inside a `metered_turn` use the
        yielded provider's `.generate(...)` to avoid double charging.

        `max_tokens` defaults to the model's own ceiling — how much room
        a response needs is a fact about the model, not about the caller
        that happens to be asking."""
        self._require_chat()
        if self._has_payer(user, project):
            self._precheck_chat(user, project)
        response = self.provider(ledger=ledger).generate(
            system=system,
            messages=messages,
            tools=tools,
            max_tokens=self._resolve_max_tokens(max_tokens),
            tool_choice=tool_choice,
            usage_scope=usage_scope,
            usage_kind=usage_kind,
            reasoning=reasoning,
        )
        if self._has_payer(user, project):
            self._charge_chat(
                user,
                ChatUsage(
                    input_tokens=response.input_tokens,
                    output_tokens=response.output_tokens,
                    cached_input_tokens=response.cached_input_tokens,
                    cache_creation_input_tokens=response.cache_creation_input_tokens,
                ),
                project,
            )
        return response

    def try_generate(
        self,
        *,
        user: 'CustomUser',
        system: str,
        messages: list[dict[str, Any]],
        tools: list[dict[str, Any]],
        max_tokens: int | None = None,
        tool_choice: dict[str, Any] | None = None,
        usage_scope: 'UsageScope | None' = None,
        usage_kind: Any = None,
        ledger: 'TokenLedger | None' = None,
        project=None,
    ) -> 'ProviderResponse | None':
        """Silent variant: returns `None` when the user can't afford
        the call. Background paths use this to skip without erroring."""
        from apps.billing.exceptions import QuotaExceeded

        try:
            return self.generate(
                system=system, messages=messages, tools=tools,
                max_tokens=max_tokens, tool_choice=tool_choice,
                usage_scope=usage_scope, usage_kind=usage_kind,
                ledger=ledger, user=user, project=project,
            )
        except QuotaExceeded:
            logger.info(
                'ai_model: silent skip for user %s on model %s',
                user.pk, self.id,
            )
            return None

    # ── realtime ──────────────────────────────────────────────────────

    def realtime_provider(self) -> 'RealtimeProvider':
        self._require_realtime()
        from apps.ai.framework.models.providers import get_realtime_provider_class

        return get_realtime_provider_class(self.vendor)()

    def mint_session(
        self,
        agent,
        *,
        voice: str = '',
        user: 'CustomUser | None' = None,
        project=None,
        conversation=None,
        call=None,
        extra_instructions: str = '',
        organization=None,
    ) -> 'RealtimeSession':
        self._require_realtime()
        if self._has_payer(user, project):
            self._precheck_voice(user, project, organization)
        # `voice` is forwarded unresolved so the provider's own
        # fallback chain (caller > agent persona > model default)
        # runs intact. `call` is forwarded so the prompt builder can
        # read `Call.agenda` without an extra DB fetch — session
        # bootstrap already has the row in hand.
        return self.realtime_provider().mint_session(
            agent,
            model=self.id,
            voice=voice,
            user=user,
            project=project,
            conversation=conversation,
            call=call,
            extra_instructions=extra_instructions,
        )

    async def open_bridge(
        self,
        agent,
        *,
        voice: str = '',
        user=None,
        project=None,
        conversation=None,
        call=None,
        extra_instructions: str = '',
    ) -> Any:
        self._require_realtime()
        return await self.realtime_provider().open_bridge(
            agent,
            model=self.id,
            voice=voice,
            user=user,
            project=project,
            conversation=conversation,
            call=call,
            extra_instructions=extra_instructions,
        )

    async def send_event(self, bridge: Any, payload: dict[str, Any]) -> None:
        self._require_realtime()
        await self.realtime_provider().send_event(bridge, payload)

    def build_session_update(
        self,
        *,
        instructions: str | None = None,
        voice: str | None = None,
    ) -> dict[str, Any]:
        self._require_realtime()
        return self.realtime_provider().build_session_update(
            instructions=instructions, voice=voice,
        )

    @property
    def default_voice(self) -> str:
        self._require_realtime()
        return self.realtime_provider().default_voice

    def settle_voice(
        self,
        user: 'CustomUser',
        usage: VoiceUsage,
        *,
        scope: 'UsageScope | None' = None,
        project=None,
        organization=None,
    ) -> None:
        """Charge a finalized voice session and record one
        `LLMUsage(kind=VOICE_SETTLEMENT)` row with measured COGS.

        `scope` is optional — when omitted, the LLMUsage row carries
        only the user FK. Voice consumers should pass a scope with the
        `conversation` (and ideally the wrapping `Call`-linked
        AgentRun) so per-conversation cost rolls up cleanly.
        """
        self._require_realtime()
        from apps.billing.services import AICreditMeterService

        self._record_voice_usage(user, usage, scope)
        cost = self._credits_for_voice(usage)
        if cost <= 0:
            return
        overrun = AICreditMeterService().charge_with_spillover(
            user, cost, project=project, organization=organization,
        )
        if overrun > 0:
            logger.warning(
                'ai_model: voice settle overran balance for user %s '
                '(model=%s usage=%r cost=%d overrun=%d)',
                user.pk, self.id, usage, cost, overrun,
            )

    def _record_voice_usage(
        self,
        user: 'CustomUser',
        usage: VoiceUsage,
        scope: 'UsageScope | None',
    ) -> None:
        from apps.ai.framework.models.usage import TokenLedger
        from apps.ai.framework.models.usage_scope import UsageScope as _Scope

        effective_scope = scope or _Scope(user=user)
        TokenLedger().record_voice(
            scope=effective_scope,
            provider=self.vendor,
            model=self.id,
            duration_seconds=usage.duration_seconds,
            audio_input_tokens=usage.audio_input_tokens,
            audio_output_tokens=usage.audio_output_tokens,
            text_input_tokens=usage.text_input_tokens,
            text_output_tokens=usage.text_output_tokens,
        )

    # ── credit translation (the only seam for formula changes) ────────

    def credits_for_chat(self, usage: ChatUsage) -> int:
        """Public read of the chat credit formula. Used by the usage
        ledger to stamp `LLMUsage.credits_charged` for the register."""
        return self._credits_for_chat(usage)

    def credits_for_voice(self, usage: VoiceUsage) -> int:
        """Public read of the voice credit formula (see
        `credits_for_chat`)."""
        return self._credits_for_voice(usage)

    def _credits_for_chat(self, usage: ChatUsage) -> int:
        if self.chat is None:
            return 0
        cost = (
            (usage.input_tokens / 1000.0) * self.chat.credits_per_kilo_input
            + (usage.output_tokens / 1000.0) * self.chat.credits_per_kilo_output
            + (usage.cached_input_tokens / 1000.0)
            * self.chat.cached_input_credit_rate
            + (usage.cache_creation_input_tokens / 1000.0)
            * self.chat.cache_creation_credit_rate
        )
        return whole_credits(cost)

    def _credits_for_voice(self, usage: VoiceUsage) -> int:
        if self.realtime is None:
            return 0
        rt = self.realtime
        has_tokens = (
            usage.audio_input_tokens
            or usage.audio_output_tokens
            or usage.text_input_tokens
            or usage.text_output_tokens
        )
        if has_tokens:
            cost = (
                (usage.audio_input_tokens / 1000.0) * rt.audio_credits_per_kilo_input
                + (usage.audio_output_tokens / 1000.0) * rt.audio_credits_per_kilo_output
                + (usage.text_input_tokens / 1000.0) * rt.text_credits_per_kilo_input
                + (usage.text_output_tokens / 1000.0) * rt.text_credits_per_kilo_output
            )
            return whole_credits(cost)
        if usage.duration_seconds <= 0:
            return 0
        return math.ceil(usage.duration_seconds / 60) * rt.credits_per_minute

    # ── billing primitives ────────────────────────────────────────────

    def _resolve_max_tokens(self, requested: int | None) -> int:
        if requested is not None:
            return requested
        return self.chat.max_output_tokens if self.chat else 8192

    @staticmethod
    def _has_payer(user, project) -> bool:
        """Whether this call can be billed to anyone.

        A project is enough on its own: its organisation pays, and
        `BillingSubjectService.for_project` resolves that without
        consulting the user at all. Gating on the user instead left
        every unattended project-scoped call — a router decision, a
        background pass — recording its tokens and paying for none of
        them, which is the shape of free work nobody asked for.
        """
        return user is not None or project is not None

    def _precheck_chat(self, user: 'CustomUser | None', project=None, organization=None) -> None:
        if self._is_free_chat():
            return
        from apps.billing.services import AICreditMeterService

        AICreditMeterService().precheck(user, 1, project=project, organization=organization)

    def _charge_chat(
        self, user: 'CustomUser | None', usage: ChatUsage, project=None,
    ) -> None:
        """Charge a single generate's worth of usage. Used by the
        one-shot `generate(...)` path; the metered-turn path charges the
        folded per-call total via `_charge_chat_credits`."""
        self._charge_chat_credits(
            user, self._credits_for_chat(usage), project=project,
        )

    def _charge_chat_credits(
        self,
        user: 'CustomUser | None',
        credits: int,
        accumulator: '_ChatTurnAccumulator | None' = None,
        project=None,
        organization=None,
    ) -> None:
        """Charge a pre-summed credit total. The total is the sum of
        per-call charges (see `_ChatTurnAccumulator`), so a turn's wallet
        debit equals the sum of its LLMUsage rows — the statement stays
        reconciled with the usage page."""
        from apps.billing.services import AICreditMeterService

        if credits <= 0:
            return
        overrun = AICreditMeterService().charge_with_spillover(
            user, credits, project=project, organization=organization,
        )
        if overrun > 0:
            detail = (
                f'in={accumulator.input_tokens} out={accumulator.output_tokens}'
                if accumulator is not None else ''
            )
            logger.warning(
                'ai_model: chat turn overran balance for user %s '
                '(model=%s credits=%d overrun=%d %s)',
                user.pk, self.id, credits, overrun, detail,
            )

    def _precheck_voice(self, user: 'CustomUser', project=None, organization=None) -> None:
        from apps.billing.services import AICreditMeterService

        AICreditMeterService().precheck(user, 1, project=project, organization=organization)

    def _is_free_chat(self) -> bool:
        if self.chat is None:
            return True
        return (
            self.chat.credits_per_kilo_input == 0.0
            and self.chat.credits_per_kilo_output == 0.0
        )

    # ── guards ────────────────────────────────────────────────────────

    def _require_chat(self) -> None:
        if self.chat is None:
            raise ModelDoesNotSupport(
                f'Model {self.id!r} has no chat profile.',
            )

    def _require_realtime(self) -> None:
        if self.realtime is None:
            raise ModelDoesNotSupport(
                f'Model {self.id!r} has no realtime profile.',
            )
