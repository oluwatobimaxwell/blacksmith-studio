"""`TestingCard` — what a testing tool's card shows of its call."""
from __future__ import annotations

from typing import Any

__all__ = ['TestingCard']

#: The most test case titles a card names.
MOST_SHOWN = 25


class TestingCard:
    """The call as its card reads it: the titles of the cases written; the case the preview was tried for and the
    sandbox port it was opened on; or the case marked, its result and the note. Never the steps or why a case was
    written: the checklist holds those."""

    @classmethod
    def of(cls, tool: str, payload: dict[str, Any]) -> dict[str, Any]:
        if tool == 'save_test_cases':
            return {'tool': tool, 'titles': [str(case.get('title') or '') for case in cls._dicts(payload.get('cases'))]}
        card = {'tool': tool, 'case_id': str(payload.get('case_id') or '')}
        if tool == 'use_preview':
            port = payload.get('port')
            return {**card, 'port': port if isinstance(port, int) else None}
        return {**card, 'result': str(payload.get('result') or ''), 'note': str(payload.get('note') or '')}

    @staticmethod
    def _dicts(items: Any) -> list[dict[str, Any]]:
        return [each for each in items or [] if isinstance(each, dict)][:MOST_SHOWN]
