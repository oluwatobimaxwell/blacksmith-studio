"""`GateResponse` — a gate's reply, as Django sends it."""

from __future__ import annotations

from typing import AsyncIterator, Iterator

from asgiref.sync import sync_to_async
from django.http import HttpResponse, StreamingHttpResponse

from apps.sandboxes.services.gate_reply import GateReply

__all__ = ['GateResponse']

_END = object()


class GateResponse:
    @classmethod
    def of(cls, reply: GateReply) -> HttpResponse:
        if isinstance(reply.body, bytes):
            response: HttpResponse = HttpResponse(reply.body, status=reply.status)
        else:
            body = reply.body if hasattr(reply.body, '__aiter__') else cls._relayed(reply.body)
            response = StreamingHttpResponse(body, status=reply.status)
        for name, value in reply.headers.items():
            response[name] = value
        return response

    @staticmethod
    async def _relayed(chunks: Iterator[bytes]) -> AsyncIterator[bytes]:
        """A sync stream sent as it arrives. Under ASGI Django reads a sync
        iterator whole before sending any of it, which for a clone is the
        whole pack held in the backend's memory. Each piece is pulled on a
        worker thread instead, off the event loop."""
        pull = sync_to_async(next, thread_sensitive=False)
        try:
            while (chunk := await pull(chunks, _END)) is not _END:
                yield chunk
        finally:
            close = getattr(chunks, 'close', None)
            if close is not None:
                await sync_to_async(close, thread_sensitive=False)()
