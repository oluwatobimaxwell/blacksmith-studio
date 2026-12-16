"""`TestCaseDraft` — one test case the QA engineer wrote."""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any, ClassVar

__all__ = ['TestCaseDraft']

MAX_TITLE_CHARS = 200
MAX_CASES = 15
MAX_GROUNDS = 8

#: What a case is for: what the ticket asks, or what the change may have broken.
KINDS = ('ticket', 'regression')


@dataclass(frozen=True)
class TestCaseDraft:
    title: str
    #: How to run it, as numbered steps a person can follow.
    steps: str
    #: What should happen when it passes.
    expected: str
    #: `ticket` or `regression`.
    kind: str = 'ticket'
    #: Where it is done: the screen, route or endpoint, as the code names it.
    where: str = ''
    #: For a regression case, what changed and what else it touches.
    why: str = ''
    #: The files the case was written from.
    grounds: tuple[str, ...] = field(default_factory=tuple)
    #: In a chat that works tickets, the code of the ticket the case checks; '' for none.
    ticket: str = ''

    #: What the agent is asked to answer with.
    SCHEMA: ClassVar[dict[str, Any]] = {
        'type': 'object',
        'properties': {
            'cases': {
                'type': 'array',
                'items': {
                    'type': 'object',
                    'properties': {
                        'kind': {'type': 'string', 'enum': list(KINDS)},
                        'title': {'type': 'string'},
                        'where': {'type': 'string'},
                        'steps': {'type': 'string'},
                        'expected': {'type': 'string'},
                        'why': {'type': 'string'},
                        'grounds': {'type': 'array', 'items': {'type': 'string'}},
                    },
                    'required': ['kind', 'title', 'where', 'steps', 'expected', 'why', 'grounds'],
                    'additionalProperties': False,
                },
            },
        },
        'required': ['cases'],
        'additionalProperties': False,
    }

    @classmethod
    def from_answer(cls, answer: Any) -> list['TestCaseDraft'] | None:
        """The cases the agent gave, or None when it gave nothing usable.
        An empty list is an answer: the change needs no new cases."""
        if not isinstance(answer, dict) or not isinstance(answer.get('cases'), list):
            return None
        drafts = []
        for raw in answer['cases'][:MAX_CASES]:
            if not isinstance(raw, dict):
                continue
            title = str(raw.get('title') or '').strip()[:MAX_TITLE_CHARS]
            if not title:
                continue
            kind = raw.get('kind') if raw.get('kind') in KINDS else 'ticket'
            grounds = raw.get('grounds') if isinstance(raw.get('grounds'), list) else []
            drafts.append(cls(
                title=title,
                steps=str(raw.get('steps') or '').strip(),
                expected=str(raw.get('expected') or '').strip(),
                kind=kind,
                where=str(raw.get('where') or '').strip()[:MAX_TITLE_CHARS],
                why=str(raw.get('why') or '').strip(),
                grounds=tuple(str(path).strip() for path in grounds[:MAX_GROUNDS] if str(path).strip()),
                ticket=str(raw.get('ticket') or '').strip(),
            ))
        return drafts
