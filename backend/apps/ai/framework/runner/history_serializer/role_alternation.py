"""Anthropic requires messages to alternate `user` / `assistant`.

Two adjacent same-role messages — the common cause is a user who
retried after a turn failed mid-flight (the prior user message is
already persisted, the new one stacks on top) — get merged into one by
concatenating their content blocks in order.

Run this AFTER orphan-pairing so synthetic `tool_result` messages can
still slot in legally between an assistant turn and the next user
input.
"""

from __future__ import annotations

from typing import Any


def collapse_consecutive_same_role(
    serialized: list[dict[str, Any]],
) -> list[dict[str, Any]]:
    if not serialized:
        return serialized
    out: list[dict[str, Any]] = [
        {'role': serialized[0]['role'], 'content': list(serialized[0]['content'])}
    ]
    for entry in serialized[1:]:
        last = out[-1]
        if entry.get('role') == last.get('role'):
            last['content'] = list(last['content']) + list(entry['content'])
        else:
            out.append(
                {'role': entry['role'], 'content': list(entry['content'])},
            )
    return out
