"""`SessionAnswer` — a studio tool's result as the code session reads it: words, with the status they come with."""

from __future__ import annotations

import json

from django.http import HttpResponse

from studio.agent.tools.base import RefusalStatus, ToolResult

__all__ = ['SessionAnswer']


class SessionAnswer:
    #: The type of an answer with a picture: its data, its words among it, and the picture, as JSON.
    SHOWN = 'application/vnd.blacksmith.shown+json'

    @classmethod
    def of(cls, result: ToolResult, *, location: str = '') -> HttpResponse:
        """Done: its words, its data as JSON, or its data with a picture. Refused: why. Waiting: what on, as a 202 naming where to ask again."""
        if result.is_waiting:
            response = cls.said(result.message, 202)
            response['Location'] = location
            return response
        if not result.is_ok:
            return cls.said(result.message, RefusalStatus.status_of(result.reason))
        if result.image is not None:
            body = json.dumps({**result.data, 'image': result.image.to_wire()}, default=str)
            return HttpResponse(body, status=200, content_type=cls.SHOWN)
        if set(result.data) == {'text'}:
            return cls.said(result.data['text'], 200)
        return cls.said(json.dumps(result.data, default=str), 200)

    @staticmethod
    def said(text: str, status: int) -> HttpResponse:
        return HttpResponse(text.rstrip('\n') + '\n', status=status, content_type='text/plain; charset=utf-8')
