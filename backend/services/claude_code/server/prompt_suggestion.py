"""`PromptSuggestion` — what the developer might send next, as Claude Code predicts it after a reply.

The CLI writes one only when asked twice: the `--prompt-suggestions` flag, and `CLAUDE_CODE_ENABLE_PROMPT_SUGGESTION`,
without which it never suggests in a run with no one at a terminal. It comes after the reply's result, as a message the
SDK does not know and drops (`SessionMessages` keeps it). Often there is none: the CLI skips a reply's when the model
finds nothing worth suggesting, or writes more than a message.
"""
from __future__ import annotations

from typing import Any

__all__ = ['PromptSuggestion']


class PromptSuggestion:
    TYPE = 'prompt_suggestion'
    FLAGS: dict[str, str | None] = {'prompt-suggestions': None}
    ENV = {'CLAUDE_CODE_ENABLE_PROMPT_SUGGESTION': 'true'}

    @classmethod
    def is_one(cls, data: Any) -> bool:
        return isinstance(data, dict) and data.get('type') == cls.TYPE

    @staticmethod
    def text_of(data: dict[str, Any]) -> str:
        suggestion = data.get('suggestion')
        return suggestion.strip() if isinstance(suggestion, str) else ''
