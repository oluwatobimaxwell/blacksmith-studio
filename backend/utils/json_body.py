"""`json_body` — a request's JSON object, or an empty one."""

from __future__ import annotations

import json
from typing import Any

__all__ = ['json_body']


def json_body(request: Any) -> dict[str, Any]:
    """The body as a JSON object; `{}` when it is empty, not JSON, or not an object."""
    try:
        found = json.loads(request.body or b'{}')
    except ValueError:
        return {}
    return found if isinstance(found, dict) else {}
