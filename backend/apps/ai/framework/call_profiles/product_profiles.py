from __future__ import annotations


from collections.abc import Callable
from typing import TYPE_CHECKING

from apps.ai.framework.call_profiles.base import CallProfile

if TYPE_CHECKING:
    from apps.ai.framework.context import AgentContext

__all__ = ['ProductProfiles']


class ProductProfiles:
    """How a product's own kinds of conversation go. It registers them when it starts."""

    _resolvers: dict[str, Callable[['AgentContext'], CallProfile | None]] = {}

    @classmethod
    def register(cls, kind: str, resolver: Callable[['AgentContext'], CallProfile | None]) -> None:
        cls._resolvers[kind] = resolver

    @classmethod
    def of(cls, ctx: 'AgentContext') -> CallProfile | None:
        resolver = cls._resolvers.get(ctx.conversation.kind) if ctx.conversation is not None else None
        return resolver(ctx) if resolver else None
