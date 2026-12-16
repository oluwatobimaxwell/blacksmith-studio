from __future__ import annotations

from abc import ABC, abstractmethod
from dataclasses import dataclass
from typing import TYPE_CHECKING, Any, Callable, ClassVar

if TYPE_CHECKING:
    from apps.ai.framework.models.providers.anthropic_files import AnthropicFileStore
    from apps.ai.models import LLMUsageKind
    from apps.ai.framework.models.usage_scope import UsageScope
    from apps.ai.framework.models.usage import TokenLedger


class ProviderUnavailableError(RuntimeError):
    """Raised when an LLM provider returns a terminal upstream
    failure (5xx, 529 overloaded, persistent timeout) after the
    SDK's own retry budget has been exhausted."""


@dataclass(frozen=True)
class ProviderResponse:
    """One model turn, normalised across providers.

    `input_tokens` excludes cache reads — for Anthropic-shaped APIs the
    provider returns input tokens *after* the cache was consulted, with
    cache reads/creation reported separately. Providers that don't
    surface caching info leave those fields at zero.
    """

    content_blocks: list[dict[str, Any]]
    stop_reason: str
    input_tokens: int
    output_tokens: int
    cached_input_tokens: int = 0
    cache_creation_input_tokens: int = 0


#: Fallback ceiling for a direct provider call. Anything going through
#: `AIModel` gets that model's own `max_output_tokens` instead; this is
#: only what a caller holding a raw provider falls back to. Kept in step
#: with `ChatProfile.max_output_tokens` — the old 2048 truncated
#: reasoning models mid-thought, before they named a tool.
DEFAULT_MAX_OUTPUT_TOKENS = 8192

class LLMProvider(ABC):
    vendor: ClassVar[str]

    #: Whether this provider's translation layer actually forwards
    #: image / document blocks. Distinct from the *model's*
    #: `supports_vision`: a provider can be pointed at a vision-capable
    #: model and still drop media on the floor because its translation
    #: only carries text. Both have to be true for an attachment to be
    #: worth sending — otherwise we'd pay to prepare a block that never
    #: reaches the model.
    carries_media_blocks: ClassVar[bool] = True


    def __init__(self, *, ledger: 'TokenLedger | None' = None) -> None:
        self._ledger = ledger
        self._model: str = ''

    def file_store(self) -> 'AnthropicFileStore | None':
        """Where this provider's attachments are uploaded once and then
        referenced by id. None sends them inline."""
        return None

    @property
    def model(self) -> str:
        return self._model

    @abstractmethod
    def generate(
        self,
        *,
        system: str,
        messages: list[dict[str, Any]],
        tools: list[dict[str, Any]],
        max_tokens: int = DEFAULT_MAX_OUTPUT_TOKENS,
        tool_choice: dict[str, Any] | None = None,
        usage_scope: 'UsageScope | None' = None,
        usage_kind: 'LLMUsageKind | str | None' = None,
        cache_prefix: bool = False,
        on_text: Callable[[str], None] | None = None,
        reasoning: bool = True,
    ) -> ProviderResponse:
        """Send one model turn. `tool_choice` forces a specific tool
        call (used by single-shot structured-output callers like the
        agent router). When `usage_scope` is provided, the call is
        recorded in the token ledger after a successful response —
        callers don't need to wire the ledger themselves.

        `cache_prefix` is the caller asserting that this request's
        prefix will recur — a growing conversation, not a one-shot
        call. Providers that support explicit prompt caching may write
        a cache entry when it is set. Off by default because a cache
        write costs more than a plain read, so a prefix that is never
        re-sent is strictly worse for having been cached.

        `on_text` is handed the reply's prose as it is written, a few
        characters at a time, for a reader watching it arrive. A
        provider that cannot stream ignores it and the reader sees the
        reply once it is whole; the response returned is the same
        either way.

        `reasoning=False` asks a model that reasons before it answers
        to answer straight away, for a turn where speed matters more
        than deliberation. A model that does not reason ignores it."""

    def count_tokens(
        self,
        *,
        system: str,
        messages: list[dict[str, Any]],
        tools: list[dict[str, Any]],
    ) -> int | None:
        """Input tokens this exact request would consume, or `None`
        when the provider can't tell us.

        Not abstract on purpose: a provider with no counting endpoint
        should degrade to "unknown" rather than force every caller to
        branch on vendor. Callers must treat `None` as "no measurement
        available", never as zero."""
        return None

    def _record_usage(
        self,
        response: ProviderResponse,
        scope: 'UsageScope | None',
        kind: 'LLMUsageKind | str | None',
    ) -> None:
        if scope is None:
            return
        ledger = self._get_ledger()
        from apps.ai.models import LLMUsageKind

        ledger.record(
            scope=scope,
            kind=kind or LLMUsageKind.AGENT_TURN,
            provider=self.vendor,
            model=self.model,
            input_tokens=response.input_tokens,
            output_tokens=response.output_tokens,
            cached_input_tokens=response.cached_input_tokens,
            cache_creation_input_tokens=response.cache_creation_input_tokens,
        )

    def fast_fail(self, timeout: float) -> 'LLMProvider':
        """For a call its caller can do without: give up after `timeout`
        seconds, with no retries, so a slow upstream costs a moment
        rather than the turn."""
        self._client = self._client.with_options(timeout=timeout, max_retries=0)
        return self

    def _get_ledger(self) -> 'TokenLedger':
        if self._ledger is None:
            from apps.ai.framework.models.usage import TokenLedger

            self._ledger = TokenLedger()
        return self._ledger
