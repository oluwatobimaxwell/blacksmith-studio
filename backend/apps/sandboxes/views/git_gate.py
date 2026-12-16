"""The git gate's HTTP door. Everything it decides is `GitGate`'s."""

from __future__ import annotations

from django.http import HttpRequest, HttpResponse
from django.views.decorators.csrf import csrf_exempt

from apps.sandboxes.services.git_gate import GitGate
from apps.sandboxes.views.gate_response import GateResponse

__all__ = ['git_gate']


@csrf_exempt
def git_gate(request: HttpRequest, token: str, path: str) -> HttpResponse:
    """Git smart HTTP, for a sandbox holding a grant. Not an API: git is
    the only client, so no session, no CSRF, and no JSON."""
    reply = GitGate().handle(
        token=token,
        path=path,
        method=request.method or 'GET',
        service=request.GET.get('service', ''),
        headers={name.lower(): value for name, value in request.headers.items()},
        read=request.read,
    )
    return GateResponse.of(reply)
