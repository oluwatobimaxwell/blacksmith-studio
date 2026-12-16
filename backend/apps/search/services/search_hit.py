"""The one row shape every source normalises into.

Deliberately carries ids and names, never URLs: which screen a task
opens on is the frontend's routing decision, and a backend that
emitted React paths would have to be redeployed to survive a route
rename.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any


@dataclass(frozen=True)
class HitTrail:
    """Where the object lives — enough for a breadcrumb, and enough
    for the client to build its own link."""

    workspace_id: str = ''
    workspace_name: str = ''
    project_id: str = ''
    project_name: str = ''
    #: The nearest container: a sprint for a task, a channel for a
    #: message, a track for a topic. `parent_id` is what the client
    #: needs to build a link; `parent_label` is what a reader needs.
    parent_id: str = ''
    parent_label: str = ''

    def as_dict(self) -> dict[str, Any]:
        return {
            'workspace_id': self.workspace_id,
            'workspace_name': self.workspace_name,
            'project_id': self.project_id,
            'project_name': self.project_name,
            'parent_id': self.parent_id,
            'parent_label': self.parent_label,
        }


@dataclass(frozen=True)
class HitMeta:
    label: str
    tone: str = 'neutral'

    def as_dict(self) -> dict[str, Any]:
        return {'label': self.label, 'tone': self.tone}


@dataclass
class SearchHit:
    id: str
    kind: str
    title: str
    snippet: str = ''
    trail: HitTrail = field(default_factory=HitTrail)
    updated_at: str = ''
    avatar_url: str = ''
    meta: list[HitMeta] = field(default_factory=list)

    #: Filled by the ranker, not the source.
    lexical_score: float = 0.0
    semantic_score: float = 0.0
    matched_terms: list[str] = field(default_factory=list)

    @property
    def score(self) -> float:
        return round(self.lexical_score + self.semantic_score, 3)

    @property
    def match(self) -> str:
        """Which leg earned the row its place.

        The client marks a purely semantic hit so a result that shares
        none of the typed words does not read as a bug. That is only
        answerable here, where both legs are known.
        """
        if self.lexical_score > 0 and self.semantic_score > 0:
            return 'both'
        return 'lexical' if self.lexical_score > 0 else 'semantic'

    def as_dict(self) -> dict[str, Any]:
        return {
            'id': self.id,
            'kind': self.kind,
            'title': self.title,
            'snippet': self.snippet,
            'trail': self.trail.as_dict(),
            'updated_at': self.updated_at,
            'avatar_url': self.avatar_url,
            'meta': [m.as_dict() for m in self.meta],
            'match': self.match,
            'score': self.score,
            'matched_terms': sorted(set(self.matched_terms)),
        }
