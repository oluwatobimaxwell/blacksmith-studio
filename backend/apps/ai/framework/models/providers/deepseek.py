"""DeepSeek provider — Anthropic-compatible Messages API.

DeepSeek serves an Anthropic-compatible Messages endpoint at
`https://api.deepseek.com/anthropic`. We reuse `AnthropicProvider`'s
translation layer wholesale and only override `__init__` to swap the
client config (API key + base URL).
"""

from __future__ import annotations

import logging
from typing import TYPE_CHECKING, Any, Callable

from utils.instance import InstanceValues

from apps.ai.framework.models.providers.anthropic import AnthropicProvider
from apps.ai.framework.models.providers.base import ProviderResponse
from apps.ai.framework.models.providers.deepseek_files import DEEPSEEK_BASE_URL, DeepSeekFileStore
from apps.ai.framework.models.providers.deepseek_text_stream import DeepSeekTextStream
from apps.ai.framework.models.providers.deepseek_tool_markup import DeepSeekToolMarkup

if TYPE_CHECKING:
    from apps.ai.models import LLMUsageKind
    from apps.ai.framework.models.usage import TokenLedger
    from apps.ai.framework.models.usage_scope import UsageScope


logger = logging.getLogger(__name__)


#: Only for a provider built with no model; every agent turn passes one.
DEFAULT_MODEL = 'deepseek-flash'


class DeepSeekProvider(AnthropicProvider):
    vendor = 'deepseek'

    # DeepSeek serves the Messages endpoint and its Files API, under the
    # same beta header, but not `count_tokens`: inherited unchanged, that
    # would be a request to a route that isn't there.
    token_counting_enabled = False

    def file_store(self) -> DeepSeekFileStore:
        return DeepSeekFileStore()

    def __init__(
        self,
        model: str = DEFAULT_MODEL,
        *,
        max_retries: int = 4,
        ledger: 'TokenLedger | None' = None,
    ) -> None:
        from anthropic import Anthropic

        from apps.ai.framework.models.providers.base import LLMProvider

        LLMProvider.__init__(self, ledger=ledger)
        self._model = model
        api_key = InstanceValues.get('DEEPSEEK_API_KEY')
        if not api_key:
            raise RuntimeError(
                'DEEPSEEK_API_KEY is not configured. Set it in the environment or the setup wizard '
                'to use the DeepSeek provider.',
            )
        self._client = Anthropic(
            api_key=api_key,
            base_url=DEEPSEEK_BASE_URL,
            max_retries=max_retries,
        )

    def generate(
        self,
        *,
        system: str,
        messages: list[dict[str, Any]],
        tools: list[dict[str, Any]],
        max_tokens: int = 2048,
        tool_choice: dict[str, Any] | None = None,
        usage_scope: 'UsageScope | None' = None,
        usage_kind: 'LLMUsageKind | str | None' = None,
        cache_prefix: bool = False,
        on_text: Callable[[str], None] | None = None,
        reasoning: bool = True,
    ) -> ProviderResponse:
        """`cache_prefix` is accepted and dropped. DeepSeek caches
        context automatically, and its Anthropic-compatible endpoint
        does not take Anthropic's explicit `cache_control` markers —
        forwarding them risks a 400 in exchange for a saving the
        platform already makes on its own. Logged rather than silent,
        so nobody spends an afternoon asking why the ledger shows no
        cache writes on this vendor."""
        if cache_prefix:
            logger.debug(
                'deepseek: dropping cache_prefix — context caching is '
                'automatic and needs no explicit breakpoints.',
            )
        # DeepSeek V4 reasons in chain-of-thought by default (their
        # version of Anthropic's "thinking mode"), which the upstream rejects
        # when paired with a name-pinned tool_choice. Downgrade to
        # `{type:'any'}` so callers still get "force *a* tool call"
        # semantics without the constraint clash.
        stream = DeepSeekTextStream(on_text) if on_text else None
        response = super().generate(
            system=system,
            messages=messages,
            tools=tools,
            max_tokens=max_tokens,
            tool_choice=_compat_tool_choice(tool_choice),
            usage_scope=usage_scope,
            usage_kind=usage_kind,
            cache_prefix=False,
            on_text=stream.write if stream else None,
            reasoning=reasoning,
        )
        if stream:
            stream.flush()
        return DeepSeekToolMarkup().recover(response)

    def _reasoning_request(self, reasoning: bool) -> dict[str, Any]:
        """V4 reasons unless told not to. Once a turn has answered
        without reasoning it cannot start mid-tool-loop: the endpoint
        then wants the reasoning of the step before, which was never
        written. So a caller decides once per turn."""
        return {} if reasoning else {'thinking': {'type': 'disabled'}}


def _compat_tool_choice(
    tool_choice: dict[str, Any] | None,
) -> dict[str, Any] | None:
    if not tool_choice or tool_choice.get('type') != 'tool':
        return tool_choice
    name = tool_choice.get('name')
    logger.debug(
        'deepseek: downgrading named tool_choice=%s to {type:any} '
        '(thinking-mode constraint)', name,
    )
    return {'type': 'any'}
