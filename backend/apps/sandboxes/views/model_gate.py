"""The model gate's HTTP door. Everything it decides is `ModelGate`'s."""

from __future__ import annotations

from django.http import HttpRequest, HttpResponse
from django.views.decorators.csrf import csrf_exempt

from apps.sandboxes.services.gate_reply import GateReply
from apps.sandboxes.services.model_gate import ModelGate
from apps.sandboxes.views.gate_response import GateResponse

__all__ = ['model_gate']

#: A turn carries the conversation so far and any images or documents in
#: it, far past Django's upload limit for a form. Read past that here, up
#: to this, rather than raising the limit for every request.
MAX_TURN_BYTES = 64 * 1024 * 1024


@csrf_exempt
async def model_gate(request: HttpRequest, path: str) -> HttpResponse:
    """The model API, for a sandbox holding a grant. Async so a turn
    streams through as it is written: a sync iterator is read whole
    under ASGI before any of it is sent."""
    body = request.read(MAX_TURN_BYTES + 1)
    if len(body) > MAX_TURN_BYTES:
        return GateResponse.of(GateReply.said(413, 'This turn is too large to send.'))
    reply = await ModelGate().forward(
        path=path,
        method=request.method or 'GET',
        query=request.META.get('QUERY_STRING', ''),
        headers={name.lower(): value for name, value in request.headers.items()},
        body=body,
    )
    return GateResponse.of(reply)
