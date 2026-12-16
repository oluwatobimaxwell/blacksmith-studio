"""The address a request came from, as best a server behind a proxy can tell."""

from __future__ import annotations

__all__ = ['client_ip', 'forwarded_ip']


def forwarded_ip(forwarded: str, remote: str | None) -> str | None:
    """Behind our proxy, the right-most forwarded address: the one the proxy added itself. Anything left of it was
    sent by the client and can be made up."""
    if forwarded:
        return forwarded.split(',')[-1].strip() or None
    return remote or None


def client_ip(request) -> str | None:
    """Best-effort: kept beside a record so there is something to place it against beyond a timestamp, never used to
    decide anything."""
    return forwarded_ip(request.META.get('HTTP_X_FORWARDED_FOR', ''), request.META.get('REMOTE_ADDR'))
