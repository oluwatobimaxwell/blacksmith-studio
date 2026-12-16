from __future__ import annotations

from typing import TYPE_CHECKING, Any, Callable

from utils.instance import InstanceValues

from apps.ai.framework.models.providers.anthropic_files import FILES_BETA
from apps.ai.framework.models.providers.base import (
    DEFAULT_MAX_OUTPUT_TOKENS,
    LLMProvider,
    ProviderResponse,
    ProviderUnavailableError,
)

if TYPE_CHECKING:
    from apps.ai.models import LLMUsageKind
    from apps.ai.framework.models.usage import TokenLedger
    from apps.ai.framework.models.usage_scope import UsageScope
    from apps.ai.framework.models.providers.anthropic_files import AnthropicFileStore


DEFAULT_MODEL = 'claude-opus-4-7'

# Bumped from the SDK default of 2 — Anthropic's 529 ("Overloaded")
# responses come in bursts during fleet-wide load; 4 retries with the
# SDK's built-in exponential backoff rides through most of them.
DEFAULT_MAX_RETRIES = 4


class AnthropicProvider(LLMProvider):
    vendor = 'anthropic'
    web_search_enabled: bool = True

    #: Anthropic-only surfaces. Subclasses that reuse this translation
    #: layer against a *compatible* endpoint (DeepSeek) must turn them
    #: off — the endpoint speaks the Messages API, not the whole
    #: Anthropic platform, so `/v1/files`, the beta messages surface,
    #: and `/v1/messages/count_tokens` are not there to call.
    files_api_enabled: bool = True
    token_counting_enabled: bool = True

    def file_store(self) -> 'AnthropicFileStore':
        from apps.ai.framework.models.providers.anthropic_files import AnthropicFileStore

        return AnthropicFileStore()
    WEB_SEARCH_MAX_USES = 5

    @staticmethod
    def web_search_tool(max_uses: int = WEB_SEARCH_MAX_USES) -> dict[str, Any]:
        """The server-side search tool, run inline by the model."""
        return {'type': 'web_search_20250305', 'name': 'web_search', 'max_uses': max_uses}

    def __init__(
        self,
        model: str = DEFAULT_MODEL,
        *,
        max_retries: int = DEFAULT_MAX_RETRIES,
        ledger: 'TokenLedger | None' = None,
    ) -> None:
        super().__init__(ledger=ledger)
        self._model = model
        from anthropic import Anthropic

        api_key = InstanceValues.get('ANTHROPIC_API_KEY')
        if not api_key:
            raise RuntimeError(
                'ANTHROPIC_API_KEY is not configured. Set it in the environment or the setup wizard to '
                'use the Anthropic provider.',
            )
        self._client = Anthropic(api_key=api_key, max_retries=max_retries)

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
        from anthropic import APIConnectionError, APIStatusError, APITimeoutError

        effective_tools = self._with_web_search(tools)
        api, files_beta = self._files_route(messages)
        try:
            raw = _send(
                api,
                on_text,
                model=self.model,
                max_tokens=max_tokens,
                system=[_cached(system)],
                messages=(
                    _with_history_cache(messages)
                    if cache_prefix else messages
                ),
                **({'tools': effective_tools} if effective_tools else {}),
                **({'tool_choice': tool_choice} if tool_choice else {}),
                **files_beta,
                **self._reasoning_request(reasoning),
            )
        except APIStatusError as exc:
            if exc.status_code >= 500:
                raise ProviderUnavailableError(
                    f'Anthropic returned {exc.status_code} after retries: '
                    f'{exc!s}',
                ) from exc
            raise
        except (APIConnectionError, APITimeoutError) as exc:
            raise ProviderUnavailableError(
                f'Anthropic connection failed after retries: {exc!s}',
            ) from exc

        response = _to_provider_response(raw)
        self._record_usage(response, usage_scope, usage_kind)
        return response

    def _reasoning_request(self, reasoning: bool) -> dict[str, Any]:
        """What the request carries to set reasoning. Nothing here:
        Claude reasons only when asked to, and nothing asks it yet."""
        return {}

    def count_tokens(
        self,
        *,
        system: str,
        messages: list[dict[str, Any]],
        tools: list[dict[str, Any]],
    ) -> int | None:
        """What this exact request will cost in input tokens, straight
        from Anthropic. Returns `None` if the count can't be taken —
        measurement must never be the thing that breaks a turn."""
        if not self.token_counting_enabled:
            return None
        effective_tools = self._with_web_search(tools)
        api, files_beta = self._files_route(messages)
        try:
            counted = api.count_tokens(
                model=self.model,
                # An empty text block is a 400 — omit `system` rather
                # than send one. No cache_control here either: this is
                # a measurement, and a breakpoint would bill a write.
                **(
                    {'system': [{'type': 'text', 'text': system}]}
                    if (system or '').strip() else {}
                ),
                messages=messages,
                **({'tools': effective_tools} if effective_tools else {}),
                **files_beta,
            )
        except Exception:
            return None
        return getattr(counted, 'input_tokens', None)

    def _files_route(
        self, messages: list[dict[str, Any]],
    ) -> tuple[Any, dict[str, Any]]:
        """`(messages surface, extra request kwargs)` for this request.

        A request naming a `file_id` has to go through the beta surface
        carrying the Files beta; everything else stays on the plain one,
        rather than routing every call through beta for the few that
        carry an attachment. Resolved once — deciding it needs a walk of
        the whole serialized history, and this runs on every turn."""
        if self.files_api_enabled and _references_a_file(messages):
            return self._client.beta.messages, {'betas': [FILES_BETA]}
        return self._client.messages, {}

    def _with_web_search(
        self, tools: list[dict[str, Any]],
    ) -> list[dict[str, Any]]:
        """Append the server-side web_search tool to the agent's own
        tools. Kept out of the `Tool` dispatcher on purpose — the model
        runs it inline, so there's nothing for the runner to execute.
        A caller that passes its own `web_search` (a lower `max_uses`,
        say) keeps it instead of the default."""
        tools = list(tools or [])
        if not self.web_search_enabled or any(tool.get('name') == 'web_search' for tool in tools):
            return tools
        return [*tools, self.web_search_tool()]


def _send(api: Any, on_text: Callable[[str], None] | None, **request: Any) -> Any:
    """The finished message, streamed when someone is watching the
    prose arrive. Both routes hand back the same message, so nothing
    downstream knows which one ran."""
    if on_text is None:
        return api.create(**request)
    with api.stream(**request) as stream:
        for text in stream.text_stream:
            on_text(text)
        return stream.get_final_message()


def _references_a_file(messages: list[dict[str, Any]]) -> bool:
    """True when any content block sources its data from an uploaded
    file rather than carrying the bytes inline."""
    for message in messages or []:
        content = message.get('content') if isinstance(message, dict) else None
        if not isinstance(content, list):
            continue
        for block in content:
            if not isinstance(block, dict):
                continue
            source = block.get('source')
            if isinstance(source, dict) and source.get('type') == 'file':
                return True
    return False


_EPHEMERAL: dict[str, Any] = {'type': 'ephemeral'}

# How far back the second breakpoint sits, in messages. One tool-loop
# iteration appends two (assistant + tool results), so three keeps the
# anchor roughly an iteration behind the tail — old enough to still be
# a valid read point once the tail moves, recent enough to stay inside
# Anthropic's block-lookback window.
_ANCHOR_LOOKBACK = 3


def _cached(text: str) -> dict[str, Any]:
    return {'type': 'text', 'text': text, 'cache_control': _EPHEMERAL}


def _mark_tail(message: dict[str, Any]) -> dict[str, Any] | None:
    """A copy of `message` with the cache marker on its last block, or
    `None` when the message cannot carry one."""
    content = message.get('content')

    if isinstance(content, str):
        blocks = [_cached(content)]
    elif (
        isinstance(content, list)
        and content
        and isinstance(content[-1], dict)
    ):
        blocks = [*content[:-1], {**content[-1], 'cache_control': _EPHEMERAL}]
    else:
        # A non-dict tail (an SDK object) cannot carry the marker.
        # Losing the cache beats sending a malformed request.
        return None

    return {**message, 'content': blocks}


def _with_history_cache(
    messages: list[dict[str, Any]],
) -> list[dict[str, Any]]:
    """Mark the conversation so its prefix caches.

    Without this only the system prompt is cached, so a large tool
    result sitting in history is re-sent at full price on every later
    request in the same run — a `read_curriculum` call, for one, puts
    ~4k tokens there and the tool loop re-sends them each iteration.

    Two breakpoints, not one. The moving tail writes the newest entry.
    The anchor exists because Anthropic only searches back a limited
    number of content blocks from a breakpoint for a usable entry: one
    tool-loop iteration appends an assistant message plus a user
    message of results, which with several parallel calls can exceed
    that window on its own — and then the tail breakpoint finds nothing
    and silently misses. The anchor sits far enough back to stay inside
    the window as the tail moves away.

    Anthropic ignores a marker below the model's minimum cacheable
    length (2048 tokens for Opus), so short prefixes simply do not
    cache. Each breakpoint costs a write surcharge, which is why there
    are two rather than one per message, and why the caller decides
    whether the prefix recurs at all via `cache_prefix`.
    """
    if not messages:
        return messages

    # Newest first: if only one of the two can be marked, the tail is
    # the one that matters.
    positions = [len(messages) - 1]
    anchor = len(messages) - 1 - _ANCHOR_LOOKBACK
    if anchor >= 0:
        positions.append(anchor)

    # Shallow list copy; only the marked entries are replaced, and each
    # replacement is a fresh dict. The caller's messages are reused
    # across SDK retries and must not accumulate markers.
    out = list(messages)
    marked_any = False
    for index in positions:
        marked = _mark_tail(out[index])
        if marked is not None:
            out[index] = marked
            marked_any = True

    return out if marked_any else messages


def _to_provider_response(response: Any) -> ProviderResponse:
    usage = response.usage
    return ProviderResponse(
        content_blocks=[block.model_dump() for block in response.content],
        stop_reason=response.stop_reason or '',
        input_tokens=usage.input_tokens,
        output_tokens=usage.output_tokens,
        cached_input_tokens=_int_attr(usage, 'cache_read_input_tokens'),
        cache_creation_input_tokens=_int_attr(
            usage, 'cache_creation_input_tokens',
        ),
    )


def _int_attr(obj: Any, name: str) -> int:
    """Read a numeric usage field defensively — providers vary in
    whether they populate cache fields, and test fixtures may stub
    `usage` with a bare object that doesn't define them."""
    value = getattr(obj, name, 0)
    return value if isinstance(value, int) else 0
