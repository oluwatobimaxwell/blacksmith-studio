"""`BlockSanitizer` — Anthropic content-block hygiene for one message's
serialized blocks.

Anthropic rejects an empty text block outright, so old rows persisted
without text (e.g. attachment-only messages from before the
synthesised-placeholder fix) would otherwise poison the next API call.
A block over `MAX_TEXT_BLOCK_CHARS` is trimmed rather than dropped —
nothing we write today comes close to that ceiling, so hitting it means
a row was persisted before attachment bodies moved out of
`content_blocks`, and re-sending a whole markdown file every turn would
hold the conversation over its token ceiling forever.

Also strips whichever blocks are valid only on an `assistant` message —
used whenever another run's turn is demoted into `user`-role context,
since Anthropic 400s if any of them appear there.
"""

from __future__ import annotations

from typing import Any

from apps.ai.framework.runner.canvas_extractor import CanvasExtractor


class BlockSanitizer:
    #: Ceiling on any single persisted text block.
    MAX_TEXT_BLOCK_CHARS: int = 24_000

    # Block types that are valid only on an `assistant` message.
    # Anthropic returns 400 when any of these appear under role `user`
    # — so we strip them whenever an assistant turn (or a tool-result
    # user turn that belongs to another agent's tool protocol) is
    # being demoted into user-role context for the current run.
    ASSISTANT_ONLY_BLOCK_TYPES = frozenset({
        'tool_use',
        'tool_result',
        'thinking',
        'redacted_thinking',
        # Server-side web search — the model's synthesized text carries
        # the answer forward; the raw search blocks are assistant-only
        # and invalid under role `user`.
        'server_tool_use',
        'web_search_tool_result',
    })

    # The tool-call protocol. A `tool_result` has to be the FIRST block
    # of its user message or Anthropic rejects the `tool_use`↔`tool_result`
    # pairing, so nothing that prepends text to a message may touch one
    # carrying these.
    TOOL_PROTOCOL_BLOCK_TYPES = frozenset({'tool_use', 'tool_result'})

    @classmethod
    def carries_tool_protocol(cls, blocks: list[dict[str, Any]]) -> bool:
        return any(
            isinstance(b, dict) and b.get('type') in cls.TOOL_PROTOCOL_BLOCK_TYPES
            for b in blocks
        )

    @classmethod
    def strip_assistant_only(
        cls, blocks: list[dict[str, Any]] | Any,
    ) -> list[dict[str, Any]]:
        """Drop content blocks that only make sense on an `assistant`
        message. Used when another agent's turn is being shown to this
        run as user-role context — extended-thinking output and the
        tool-call protocol are per-assistant-turn and Anthropic
        rejects them across role boundaries."""
        if not isinstance(blocks, list):
            return []
        return [
            b for b in blocks
            if not (
                isinstance(b, dict)
                and b.get('type') in cls.ASSISTANT_ONLY_BLOCK_TYPES
            )
        ]

    @classmethod
    def sanitize(
        cls, blocks: list[dict[str, Any]] | Any,
    ) -> list[dict[str, Any]]:
        """Strip empty text blocks and trim oversized ones. Also
        replays a canvas `tool_use` block through `CanvasExtractor` so
        its shape matches what was actually validated and stored."""
        if not isinstance(blocks, list):
            return []
        kept: list[dict[str, Any]] = []
        for block in blocks:
            if not isinstance(block, dict):
                continue
            if block.get('type') == 'text':
                text = block.get('text') or ''
                if not text.strip():
                    continue
                if len(text) > cls.MAX_TEXT_BLOCK_CHARS:
                    block = {**block, 'text': cls._truncate(text)}
            elif block.get('type') == 'tool_use':
                block = CanvasExtractor.replay_shape(block)
            kept.append(block)
        return kept

    @classmethod
    def _truncate(cls, text: str) -> str:
        return (
            text[:cls.MAX_TEXT_BLOCK_CHARS]
            + f'\n\n[truncated — {len(text):,} characters in the original]'
        )
