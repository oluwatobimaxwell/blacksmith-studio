"""`GivenAnswer` — the developer's answer to a question or a plan of the agent's, kept on the trail as JSON, read back
as words."""

from __future__ import annotations

import json
from typing import Any

__all__ = ['GivenAnswer']


class GivenAnswer:
    @classmethod
    def as_text(cls, line: str) -> str:
        """What the developer answered, as they would have said it, or the line as kept when it is not one."""
        try:
            given = json.loads(line)
        except (TypeError, ValueError):
            return line
        if not isinstance(given, dict):
            return line
        if given.get('skipped'):
            return 'I skipped your question.'
        if given.get('approved'):
            return 'I approved your plan.'
        if isinstance(given.get('note'), str):
            return f"I sent your plan back: {given['note']}"
        return cls._answers(given) or line

    @classmethod
    def words(cls, line: str) -> str:
        """The developer's own words: the answers with their notes, or a plan's note; '' for a skip or an approval."""
        try:
            given = json.loads(line)
        except (TypeError, ValueError):
            return ''
        if not isinstance(given, dict):
            return ''
        note = given.get('note') if isinstance(given.get('note'), str) else ''
        return '\n'.join(part for part in (cls._answers(given), note.strip()) if part)

    @staticmethod
    def _answers(given: dict[str, Any]) -> str:
        answers = given.get('answers') if isinstance(given.get('answers'), dict) else {}
        annotations = given.get('annotations') if isinstance(given.get('annotations'), dict) else {}
        lines = []
        for question, answer in answers.items():
            notes = (annotations.get(question) or {}).get('notes') if isinstance(annotations.get(question), dict) else ''
            lines.append(f'{question} {answer}' + (f' ({notes})' if notes else ''))
        return '\n'.join(lines)
