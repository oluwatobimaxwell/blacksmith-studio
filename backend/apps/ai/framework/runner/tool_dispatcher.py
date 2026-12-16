"""`ToolDispatcher` — runs a single assistant turn's `tool_use` blocks
and turns each into a `tool_result` block to feed back into the loop.

Stateless across turns; built fresh by the runner from the agent's
channel-filtered tool list."""

from __future__ import annotations

import dataclasses
import json
from typing import TYPE_CHECKING, Any

if TYPE_CHECKING:
    from apps.ai.framework.context import AgentContext
    from apps.ai.framework.tool import Tool


class ToolDispatcher:
    def __init__(
        self, tools: list['Tool'], ctx: 'AgentContext',
    ) -> None:
        self._tools_by_name: dict[str, 'Tool'] = {t.name: t for t in tools}
        self._ctx = ctx

    @property
    def tools(self) -> list['Tool']:
        return list(self._tools_by_name.values())

    def dispatch(
        self, content_blocks: list[dict[str, Any]], message=None,
    ) -> list[dict[str, Any]]:
        """`message` is the assistant turn these blocks came from, so a
        tool that attaches something to it does not have to go looking.
        Optional, because surfaces that dispatch without persisting a
        turn have nothing to pass."""
        ctx = (
            dataclasses.replace(self._ctx, message=message)
            if message is not None else self._ctx
        )
        results: list[dict[str, Any]] = []
        for block in content_blocks:
            if block.get('type') != 'tool_use':
                continue
            results.append(self._invoke(block, ctx))
        return results

    def _invoke(self, block: dict[str, Any], ctx=None) -> dict[str, Any]:
        name = block['name']
        tool = self._tools_by_name.get(name)
        if tool is None:
            return self._error(block, f'Unknown tool: {name}')
        try:
            raw_result = tool.run(ctx or self._ctx, **block.get('input', {}))
        except Exception as exc:  # noqa: BLE001
            return self._error(block, str(exc))
        return {
            'type': 'tool_result',
            'tool_use_id': block['id'],
            'content': self._serialize_result(raw_result),
        }

    @staticmethod
    def _error(block: dict[str, Any], message: str) -> dict[str, Any]:
        return {
            'type': 'tool_result',
            'tool_use_id': block['id'],
            'content': message,
            'is_error': True,
        }

    @staticmethod
    def _serialize_result(result: Any) -> str | list[dict[str, Any]]:
        """The result as words; one with a picture as its words and the picture, for the model to look at."""
        if isinstance(result, str):
            return result
        image = result.get('image') if isinstance(result, dict) else None
        if isinstance(image, dict) and image.get('type') == 'image':
            rest = {key: value for key, value in result.items() if key != 'image'}
            source = {'type': 'base64', 'media_type': image['media_type'], 'data': image['data']}
            return [{'type': 'text', 'text': json.dumps(rest, default=str)}, {'type': 'image', 'source': source}]
        return json.dumps(result, default=str)
