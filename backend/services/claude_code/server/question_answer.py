"""`QuestionAnswer` — how the developer answered a question the agent asked with `AskUserQuestion`.

It carries Claude Code's own shape: `answers` maps each question to the label chosen, the labels joined by ", " for
one that takes several, or the developer's own words; `annotations` maps a question to its `{notes}`. A skip is a
`Refusal`.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any

from services.claude_code.server.refusal import Refusal

__all__ = ['QuestionAnswer']


@dataclass(frozen=True)
class QuestionAnswer:
    answers: dict[str, str] = field(default_factory=dict)
    annotations: dict[str, dict[str, str]] = field(default_factory=dict)

    SKIPPED = 'The developer chose not to answer. Ask in your reply instead, or go on with what you would choose.'

    @classmethod
    def typed(cls, text: str, asked: dict[str, Any]) -> 'QuestionAnswer':
        """A message the developer wrote while the question was open: their answer to every question in it."""
        return cls(answers={question: text for question in cls.questions_in(asked)})

    @classmethod
    def parse(cls, payload: Any) -> 'QuestionAnswer | Refusal | None':
        """The answer as `/run/answer` is sent it, or None when it is not one: `{"skip": true}`, or `answers` of text
        by question, with `annotations` of notes by question."""
        if not isinstance(payload, dict):
            return None
        if payload.get('skip') is True:
            return Refusal(cls.SKIPPED)
        answers = payload.get('answers')
        if not isinstance(answers, dict) or not answers or not all(
            isinstance(key, str) and isinstance(value, str) for key, value in answers.items()
        ):
            return None
        notes = payload.get('annotations') or {}
        if not isinstance(notes, dict):
            return None
        annotations = {
            question: {'notes': note['notes']}
            for question, note in notes.items()
            if isinstance(question, str) and isinstance(note, dict) and isinstance(note.get('notes'), str)
        }
        return cls(answers=dict(answers), annotations=annotations)

    @staticmethod
    def questions_in(asked: dict[str, Any]) -> list[str]:
        return [each['question'] for each in asked.get('questions') or [] if isinstance(each, dict) and each.get('question')]

    def result(self, asked: dict[str, Any]) -> Any:
        """What the tool call is told: allowed, with the answers in its input."""
        from claude_agent_sdk import PermissionResultAllow

        return PermissionResultAllow(updated_input={**asked, 'answers': self.answers, 'annotations': self.annotations})

    def detail(self) -> dict[str, Any]:
        """As the `answered` event, and the trail, keep it."""
        return {'answers': self.answers, 'annotations': self.annotations}
