from __future__ import annotations

from collections.abc import Callable

from apps.ai.services.conversation_scope import ConversationScope

__all__ = ['ConversationScopes', 'ScopeResolver']

#: Given who asked, the workspace, the job and the agents, what the conversation is about.
ScopeResolver = Callable[..., ConversationScope]


class ConversationScopes:
    """The kinds of conversation a product adds that hang off something other than a project."""

    _resolvers: dict[str, ScopeResolver] = {}

    @classmethod
    def register(cls, kind: str, resolver: ScopeResolver) -> None:
        cls._resolvers[kind] = resolver

    @classmethod
    def of(cls, kind: str) -> ScopeResolver | None:
        return cls._resolvers.get(kind)
