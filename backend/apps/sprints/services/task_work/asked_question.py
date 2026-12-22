"""`AskedQuestion` — a question the agent put to the developer, kept on the trail as JSON, read back as words.

Kept in Claude Code's `AskUserQuestion` shape (`questions`, each with its `options`), or, on older trails, as one
question with its `options` from the retired `ask_developer` tool.
"""

from __future__ import annotations

import json
from typing import Any

__all__ = ['AskedQuestion']


class AskedQuestion:
    @classmethod
    def as_text(cls, line: str) -> str:
        """The questions and their options as the agent would have said them, or the line as kept when it is not JSON."""
        return cls.words(line) if cls._questions(line) is not None else line

    @classmethod
    def words(cls, line: str) -> str:
        """The questions and their options, or '' when the line is not a question kept as JSON."""
        questions = cls._questions(line)
        return '\n\n'.join(text for text in map(cls._one, questions) if text) if questions else ''

    @classmethod
    def first(cls, line: str) -> str:
        """The first question's words alone, or '' when the line is not a question kept as JSON."""
        questions = cls._questions(line) or [{}]
        first = questions[0] if isinstance(questions[0], dict) else {}
        return str(first.get('question') or '').strip()

    @staticmethod
    def _questions(line: str) -> list | None:
        """The call's questions, or None when the line is not JSON of one."""
        try:
            asked = json.loads(line)
        except (TypeError, ValueError):
            return None
        if not isinstance(asked, dict):
            return None
        return asked['questions'] if isinstance(asked.get('questions'), list) else [asked]

    @staticmethod
    def _one(question: Any) -> str:
        if not isinstance(question, dict):
            return ''
        parts = [str(question.get('question') or '').strip()]
        for option in question.get('options') or []:
            if isinstance(option, dict):
                parts.append(f"- {option.get('label', '')}: {option.get('description') or option.get('detail') or ''}")
        return '\n'.join(part for part in parts if part)
