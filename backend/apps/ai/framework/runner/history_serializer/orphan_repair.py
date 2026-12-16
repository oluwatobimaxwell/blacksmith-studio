"""`OrphanToolRepair` — patches history where a `tool_use` was
persisted but its `tool_result` never followed.

Anthropic requires every `tool_use` block to be paired with a
`tool_result` for that id in the immediately next message. If a
previous turn was interrupted between persisting the assistant
`tool_use` and the matching `tool_result` (token budget, exception,
network blip), the orphan poisons every subsequent call — so a
synthetic `is_error` result is injected for any id left unpaired.
"""

from __future__ import annotations

from typing import Any

from apps.ai.framework.runner.canvas_extractor import CanvasExtractor


class OrphanToolRepair:
    @classmethod
    def repair(
        cls, serialized: list[dict[str, Any]],
    ) -> list[dict[str, Any]]:
        out: list[dict[str, Any]] = []
        i = 0
        while i < len(serialized):
            entry = serialized[i]
            if entry.get('role') != 'assistant':
                out.append(entry)
                i += 1
                continue
            tool_use_ids = [
                b['id'] for b in entry['content']
                if isinstance(b, dict)
                and b.get('type') == 'tool_use'
                and b.get('id')
            ]
            if not tool_use_ids:
                out.append(entry)
                i += 1
                continue
            next_entry = serialized[i + 1] if i + 1 < len(serialized) else None
            paired: set[str] = set()
            if next_entry and next_entry.get('role') == 'user':
                for b in next_entry['content']:
                    if (
                        isinstance(b, dict)
                        and b.get('type') == 'tool_result'
                        and b.get('tool_use_id')
                    ):
                        paired.add(b['tool_use_id'])
            missing = [tid for tid in tool_use_ids if tid not in paired]
            out.append(entry)
            if not missing:
                i += 1
                continue
            blocks_by_id = {
                b['id']: b for b in entry['content']
                if isinstance(b, dict) and b.get('id')
            }
            synthetic = [
                cls._synthetic_tool_result(tid, blocks_by_id.get(tid))
                for tid in missing
            ]
            if next_entry and next_entry.get('role') == 'user':
                # Prepend synthetic results to the next user message so
                # role alternation is preserved (consecutive user
                # messages are rejected by Anthropic).
                out.append({
                    'role': 'user',
                    'content': synthetic + list(next_entry['content']),
                })
                i += 2
            else:
                out.append({'role': 'user', 'content': synthetic})
                i += 1
        return out

    @staticmethod
    def _synthetic_tool_result(
        tool_use_id: str, block: dict[str, Any] | None = None,
    ) -> dict[str, Any]:
        """Stand in for a result that was never written.

        The default reading — the call did not complete — is right for a
        tool whose work happens when the result is produced. It is wrong
        for a canvas, whose work is already done by the time the block is
        persisted: the document was validated, stored and put on screen
        during the write, so a missing result means the run was cut off
        *after* the canvas rendered, not before.

        Telling the model otherwise is not a harmless inaccuracy. It
        reads the note as its own view having failed, apologises to the
        reader and renders the whole thing again — observed nine times
        in three minutes, nine different documents, all of them already
        on screen. The block itself records which happened, so use it.
        """
        outcome = CanvasExtractor.interrupted_outcome(block)
        if outcome is not None:
            return {
                'type': 'tool_result',
                'tool_use_id': tool_use_id,
                'content': outcome,
                'is_error': False,
            }
        return {
            'type': 'tool_result',
            'tool_use_id': tool_use_id,
            'content': (
                'Tool call did not complete; the prior run was '
                'interrupted before results were captured.'
            ),
            'is_error': True,
        }
