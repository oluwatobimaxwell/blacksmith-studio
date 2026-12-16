"""OpenAI provider.

Mirror image of `AnthropicProvider`: the runner hands us Anthropic-
shaped messages/tools/responses, we translate to and from OpenAI's
chat-completions schema. Agents pick the provider transitively by
picking an OpenAI-backed model (e.g. `model = GPT_4O`); `AIModel.provider()`
resolves the vendor → this class via the providers registry.

Translation summary:
  - Anthropic `user` message with text blocks      → OpenAI `user` (joined string)
  - Anthropic `user` message with tool_result      → OpenAI `tool` messages (one each)
  - Anthropic `assistant` message with mixed       → OpenAI `assistant` with `content`
    (text + tool_use) blocks                         + `tool_calls`
  - Anthropic tool spec (name/desc/input_schema)   → OpenAI function tool
  - OpenAI finish_reason                           → Anthropic stop_reason
"""

from __future__ import annotations

import json
from typing import TYPE_CHECKING, Any, Callable

from utils.instance import InstanceValues

from apps.ai.framework.models.providers.base import (
    DEFAULT_MAX_OUTPUT_TOKENS,
    LLMProvider,
    ProviderResponse,
)

if TYPE_CHECKING:
    from apps.ai.models import LLMUsageKind
    from apps.ai.framework.models.usage import TokenLedger
    from apps.ai.framework.models.usage_scope import UsageScope

DEFAULT_MODEL = 'gpt-4o'

# OpenAI finish_reason → Anthropic stop_reason. The runner inspects
# `stop_reason == 'tool_use'` to decide whether to loop again, so the
# mapping has to be exact.
_FINISH_REASON_MAP = {
    'stop': 'end_turn',
    'tool_calls': 'tool_use',
    'length': 'max_tokens',
    'content_filter': 'end_turn',
}


class OpenAIProvider(LLMProvider):
    vendor = 'openai'

    # `_join_text` keeps only text blocks, so an image never survives
    # the translation into an OpenAI user message. GPT-4o can see —
    # this layer can't yet show it anything, and saying so keeps the
    # sender from preparing and uploading a block that gets dropped.
    carries_media_blocks = False

    def __init__(
        self,
        model: str = DEFAULT_MODEL,
        *,
        ledger: 'TokenLedger | None' = None,
    ) -> None:
        super().__init__(ledger=ledger)
        self._model = model
        from openai import OpenAI

        api_key = InstanceValues.get('OPENAI_API_KEY')
        if not api_key:
            raise RuntimeError(
                'OPENAI_API_KEY is not configured. Set it in the environment or the setup wizard to '
                'use the OpenAI provider.',
            )
        self._client = OpenAI(api_key=api_key)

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
        """`cache_prefix` is accepted and ignored: OpenAI caches long
        prompt prefixes automatically and exposes no opt-in marker, so
        there is nothing for the flag to switch on. It stays in the
        signature because the base declares it — a provider that drops
        a keyword raises `TypeError` for callers that pass it.

        `on_text` and `reasoning` likewise: this provider does not
        stream or set reasoning yet."""
        kwargs: dict[str, Any] = {
            'model': self.model,
            'max_tokens': max_tokens,
            'messages': [
                {'role': 'system', 'content': system},
                *_translate_messages(messages),
            ],
        }
        if tools:
            kwargs['tools'] = [_translate_tool_spec(t) for t in tools]
        if tool_choice:
            kwargs['tool_choice'] = _translate_tool_choice(tool_choice)
        raw = self._client.chat.completions.create(**kwargs)
        response = _to_provider_response(raw)
        self._record_usage(response, usage_scope, usage_kind)
        return response


# ── outbound: Anthropic → OpenAI ─────────────────────────────────────


def _translate_messages(
    messages: list[dict[str, Any]],
) -> list[dict[str, Any]]:
    """Anthropic-shaped history → OpenAI chat-completions messages.

    Most messages map one-to-one. Two exceptions worth flagging:
      - A `user` message whose content is tool_result blocks fans out
        into one OpenAI `tool` message per result (OpenAI doesn't
        support batching tool results into a single message).
      - An `assistant` message with both text and tool_use blocks is
        emitted as one OpenAI message with `content` + `tool_calls`.
    """
    out: list[dict[str, Any]] = []
    for msg in messages:
        role = msg.get('role')
        content = msg.get('content')
        if role == 'user' and _is_tool_result_message(content):
            out.extend(_translate_tool_results(content))
        elif role == 'user':
            out.append({'role': 'user', 'content': _join_text(content)})
        elif role == 'assistant':
            out.append(_translate_assistant(content))
    return out


def _is_tool_result_message(content: Any) -> bool:
    return (
        isinstance(content, list)
        and bool(content)
        and all(
            isinstance(b, dict) and b.get('type') == 'tool_result'
            for b in content
        )
    )


def _translate_tool_results(blocks: list[dict[str, Any]]) -> list[dict[str, Any]]:
    return [
        {
            'role': 'tool',
            'tool_call_id': block['tool_use_id'],
            'content': _stringify(block.get('content', '')),
        }
        for block in blocks
    ]


def _translate_assistant(content: Any) -> dict[str, Any]:
    if isinstance(content, str):
        return {'role': 'assistant', 'content': content}
    text_parts: list[str] = []
    tool_calls: list[dict[str, Any]] = []
    for block in content or []:
        btype = block.get('type')
        if btype == 'text':
            text_parts.append(block.get('text', ''))
        elif btype == 'tool_use':
            tool_calls.append(
                {
                    'id': block['id'],
                    'type': 'function',
                    'function': {
                        'name': block['name'],
                        'arguments': json.dumps(block.get('input', {})),
                    },
                }
            )
    out: dict[str, Any] = {'role': 'assistant'}
    out['content'] = '\n'.join(text_parts) if text_parts else None
    if tool_calls:
        out['tool_calls'] = tool_calls
    return out


def _translate_tool_spec(tool: dict[str, Any]) -> dict[str, Any]:
    return {
        'type': 'function',
        'function': {
            'name': tool['name'],
            'description': tool.get('description', ''),
            'parameters': tool.get('input_schema', {'type': 'object'}),
        },
    }


def _translate_tool_choice(choice: dict[str, Any]) -> dict[str, Any] | str:
    """Anthropic `{'type': 'tool', 'name': 'X'}` → OpenAI
    `{'type': 'function', 'function': {'name': 'X'}}`. Other shapes
    ('auto', 'any', 'none') pass through as strings."""
    if choice.get('type') == 'tool' and choice.get('name'):
        return {
            'type': 'function',
            'function': {'name': choice['name']},
        }
    if choice.get('type') in ('any', 'auto', 'none'):
        return choice['type']
    return 'auto'


def _join_text(content: Any) -> str:
    if isinstance(content, str):
        return content
    parts: list[str] = []
    for block in content or []:
        if isinstance(block, dict) and block.get('type') == 'text':
            parts.append(block.get('text', ''))
    return '\n'.join(parts)


def _stringify(value: Any) -> str:
    if isinstance(value, str):
        return value
    return json.dumps(value, default=str)


# ── inbound: OpenAI → Anthropic ──────────────────────────────────────


def _to_provider_response(response: Any) -> ProviderResponse:
    choice = response.choices[0]
    message = choice.message

    content_blocks: list[dict[str, Any]] = []
    if message.content:
        content_blocks.append({'type': 'text', 'text': message.content})
    for call in (message.tool_calls or []):
        content_blocks.append(
            {
                'type': 'tool_use',
                'id': call.id,
                'name': call.function.name,
                'input': _safe_json_loads(call.function.arguments),
            }
        )

    stop_reason = _FINISH_REASON_MAP.get(choice.finish_reason or '', 'end_turn')
    usage = response.usage
    return ProviderResponse(
        content_blocks=content_blocks,
        stop_reason=stop_reason,
        input_tokens=getattr(usage, 'prompt_tokens', 0) or 0,
        output_tokens=getattr(usage, 'completion_tokens', 0) or 0,
    )


def _safe_json_loads(text: str) -> dict[str, Any]:
    """OpenAI is supposed to emit valid JSON in `function.arguments`, but
    in edge cases it can stream truncated/malformed JSON. Treat parse
    errors as an empty input — the agent will see no args and likely
    surface that to the user, which is better than crashing."""
    try:
        loaded = json.loads(text or '{}')
    except json.JSONDecodeError:
        return {}
    return loaded if isinstance(loaded, dict) else {}
