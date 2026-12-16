"""`OAuthServer` — where a connector's members sign in, as its service describes it."""

from __future__ import annotations

from dataclasses import dataclass

__all__ = ['OAuthServer']


@dataclass(frozen=True)
class OAuthServer:
    authorize_url: str
    token_url: str
    registration_url: str
    #: What to ask for, space-separated; empty to ask for the service's default.
    scope: str
    #: The MCP server the token is for (RFC 8707), sent with every request for one.
    resource: str
    #: How the service lets a client prove itself at `token_url`.
    auth_methods: tuple[str, ...]
