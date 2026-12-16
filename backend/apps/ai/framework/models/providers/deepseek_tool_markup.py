"""DeepSeek's tool calls written as text.

DeepSeek sometimes writes its tool calls into the answer in its own
markup, `<｜DSML｜function_calls>…`, instead of returning them as
`tool_use` blocks. Read as prose, the chat shows the markup and the
tool never runs. This turns that markup back into the calls it means.
"""

from __future__ import annotations

import json
import logging
import re
import uuid
from dataclasses import replace
from typing import Any

from apps.ai.framework.models.providers.base import ProviderResponse

logger = logging.getLogger(__name__)

_BAR = '[｜|]'
_OPEN = f'<{_BAR}DSML{_BAR}'
_CLOSE = f'</{_BAR}DSML{_BAR}'
_CALLS = re.compile(f'{_OPEN}function_calls>.*?(?:{_CLOSE}function_calls>|$)', re.DOTALL)
_INVOKE = re.compile(f'{_OPEN}invoke name="([^"]+)">(.*?)(?:{_CLOSE}invoke>|$)', re.DOTALL)
_PARAMETER = re.compile(
    f'{_OPEN}parameter name="([^"]+)"(?: string="(true|false)")?>(.*?){_CLOSE}parameter>',
    re.DOTALL,
)

#: Where the markup starts: what a stream holds back once it is seen.
MARKUP_START = re.compile(_OPEN)


class DeepSeekToolMarkup:
    """Reads the markup out of a response's text and puts the calls it
    names in as `tool_use` blocks, so the turn runs them."""

    def recover(self, response: ProviderResponse) -> ProviderResponse:
        blocks: list[dict[str, Any]] = []
        calls = 0
        for block in response.content_blocks:
            text = block.get('text') if block.get('type') == 'text' else None
            if not text or not MARKUP_START.search(text):
                blocks.append(block)
                continue
            prose = _CALLS.sub('', text).strip()
            if prose:
                blocks.append({**block, 'text': prose})
            markups = _CALLS.findall(text) or [text]
            found = [self._tool_use(name, body) for markup in markups for name, body in _INVOKE.findall(markup)]
            calls += len(found)
            blocks.extend(found)
        if blocks == response.content_blocks:
            return response
        logger.info('deepseek: read %d tool call(s) out of text markup', calls)
        stop_reason = 'tool_use' if calls and response.stop_reason != 'max_tokens' else response.stop_reason
        return replace(response, content_blocks=blocks, stop_reason=stop_reason)

    def _tool_use(self, name: str, body: str) -> dict[str, Any]:
        return {
            'type': 'tool_use',
            'id': f'toolu_dsml_{uuid.uuid4().hex[:24]}',
            'name': name,
            'input': {key: self._value(raw, is_string != 'false') for key, is_string, raw in _PARAMETER.findall(body)},
        }

    @staticmethod
    def _value(raw: str, is_string: bool) -> Any:
        if is_string:
            return raw
        try:
            return json.loads(raw)
        except ValueError:
            return raw
