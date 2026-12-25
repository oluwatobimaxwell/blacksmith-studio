"""`SessionGithubToken` — the developer's GitHub token for a session's `gh`, fresh on every run of it rather than kept
in the sandbox, so it is never one that aged out."""

from __future__ import annotations

from apps.sandboxes.services.agent_tools.context import AgentToolContext

__all__ = ['SessionGithubToken']

#: What `gh` says when the developer's GitHub access is gone: the one thing that brings it back is them.
RECONNECT_GITHUB = (
    "The developer's GitHub access has ended and could not be renewed. Call the reconnect_github tool, which shows "
    'them a card to reconnect it, and try again once they say they did.'
)


class SessionGithubToken:
    def __init__(self, context: AgentToolContext) -> None:
        self._context = context

    def answer(self, *, renew: bool = False) -> tuple[str, int]:
        """The token, or what to tell the developer. `renew` after GitHub refused the last one: renewed, or, when it
        cannot be, the grant cleared so the studio asks them to reconnect."""
        from apps.github.services.connection_tokens import GithubConnectionTokenService
        from apps.github.services.live_connection import LiveConnection

        actor = self._context.actor
        connection = LiveConnection.of(actor) if actor is not None else None
        if connection is None:
            return RECONNECT_GITHUB, 409
        service = GithubConnectionTokenService()
        token = service.renew_or_forget(connection) if renew else service.fresh_token(connection)
        return (token, 200) if token else (RECONNECT_GITHUB, 409)
