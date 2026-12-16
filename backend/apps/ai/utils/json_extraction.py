"""Pull a JSON object out of a model's prose.

Every pass that asks for fenced JSON meets the same three drift modes:
the fence is there, the fence is missing and the object is bare, or the
object is wrapped in prose that ignored the instruction. Three services
had grown their own copy of the same two regexes, which is two copies
too many for a rule this easy to get subtly wrong.
"""

from __future__ import annotations

import json
import re

_FENCED = re.compile(r'```json\s*(\{.*?\})\s*```', re.DOTALL)
_BARE = re.compile(r'\{.*\}', re.DOTALL)


def find_json_object(text: str) -> dict | None:
    """The first JSON object in `text`, or `None`.

    `None` covers every failure — no object, unparseable, or an object
    that turned out to be a list. Callers log their own context, which
    is the part worth reading when a pass comes back empty.
    """
    match = _FENCED.search(text or '') or _BARE.search(text or '')
    if match is None:
        return None
    candidate = match.group(1) if match.re is _FENCED else match.group(0)
    try:
        data = json.loads(candidate)
    except json.JSONDecodeError:
        return None
    return data if isinstance(data, dict) else None
