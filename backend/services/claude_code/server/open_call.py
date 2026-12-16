"""`OpenCall` — one call waiting on the developer: what it asked, how its answer is read, and where the answer goes."""
from __future__ import annotations

import asyncio
from typing import Any, NamedTuple

from services.claude_code.server.answer import Answer
from services.claude_code.server.answer_kind import AnswerKind

__all__ = ['OpenCall']


class OpenCall(NamedTuple):
    asked: dict[str, Any]
    kind: AnswerKind
    future: 'asyncio.Future[Answer]'
