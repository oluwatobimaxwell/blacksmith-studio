"""`TunnelAnswerParts`: a dev install's answers that came in parts, joined back into one."""

from __future__ import annotations

from typing import Any, ClassVar


class TunnelAnswerParts:
    """The CLI sends an answer too big for one websocket message (Daphne takes 1 MB) as `parts` messages of the same
    id, in order, each with a piece of its base64 body. They are kept here until the last comes. An answer in more
    parts than `MOST` (the CLI's `MOST_PARTS`) is answered too big at its first part; the consumer drops the rest,
    and anything else for a request no one waits for."""

    MOST: ClassVar[int] = 64
    TOO_BIG: ClassVar[dict[str, Any]] = {'status': 413, 'content_type': 'text/plain', 'body': ''}

    def __init__(self) -> None:
        self.bodies: dict[str, list[str]] = {}

    def joined(self, content: dict[str, Any]) -> dict[str, Any] | None:
        """The whole answer once its last part is in, or too big at once; None while parts are still to come."""
        parts = content.get('parts')
        if not isinstance(parts, int) or parts <= 1:
            return content
        request_id = str(content.get('id') or '')
        if parts > self.MOST:
            self.forget(request_id)
            return {'id': request_id, **self.TOO_BIG}
        bodies = self.bodies.setdefault(request_id, [])
        bodies.append(str(content.get('body') or ''))
        if len(bodies) < parts:
            return None
        return {**content, 'body': ''.join(self.bodies.pop(request_id))}

    def forget(self, request_id: str) -> None:
        self.bodies.pop(request_id, None)
