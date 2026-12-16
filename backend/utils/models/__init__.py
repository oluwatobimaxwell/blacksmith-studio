"""Shared abstract models — one class per file, re-exported here."""

from .actor_owned import ActorOwnedModel, ActorOwnedModelMeta
from .base import BaseModel
from .searchable import (
    EMBEDDING_DIMENSIONS,
    SearchableManager,
    SearchableModel,
    is_searchable,
)
from .team_mate import TeamMate

__all__ = [
    'ActorOwnedModel',
    'ActorOwnedModelMeta',
    'BaseModel',
    'EMBEDDING_DIMENSIONS',
    'SearchableManager',
    'SearchableModel',
    'TeamMate',
    'is_searchable',
]
