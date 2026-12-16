"""Parses the model's JSON envelope into a `SummaryDraft`.

Tolerant of the same drift the enrichment parser handles — a dropped
fence, extra prose around the object. A response with no parseable
object, or with an empty `shipped`, raises `ValueError`: there is no
honest summary to store, and writing an empty one would put a blank
row on the feed.
"""

from __future__ import annotations

import json
import re
from typing import Any

from apps.ai.framework.models.providers.base import ProviderResponse

from apps.standups.services.summary.result import SummaryDraft


class SummaryResponseParser:
    def parse(self, response: ProviderResponse) -> SummaryDraft:
        text = self._extract_text(response.content_blocks)
        data = self._extract_json(text)
        shipped = str(data.get('shipped') or '').strip()
        if not shipped:
            raise ValueError('Summary response had no `shipped` content.')
        return SummaryDraft(
            shipped=shipped,
            blocked=str(data.get('blocked') or '').strip(),
            next_up=str(data.get('next_up') or '').strip(),
        )

    @staticmethod
    def _extract_text(blocks: list[dict[str, Any]]) -> str:
        parts = [
            b.get('text', '') for b in blocks
            if isinstance(b, dict) and b.get('type') == 'text'
        ]
        return '\n'.join(p for p in parts if p)

    @staticmethod
    def _extract_json(text: str) -> dict[str, Any]:
        fenced = re.search(r'```json\s*(\{.*?\})\s*```', text, re.DOTALL)
        candidate = fenced.group(1) if fenced else None
        if candidate is None:
            brace = re.search(r'\{.*\}', text, re.DOTALL)
            candidate = brace.group(0) if brace else None
        if candidate is None:
            raise ValueError('Summary response contained no JSON object.')
        try:
            data = json.loads(candidate)
        except json.JSONDecodeError as exc:
            raise ValueError(f'Summary JSON was unparseable: {exc}') from exc
        if not isinstance(data, dict):
            raise ValueError('Summary JSON was not an object.')
        return data
