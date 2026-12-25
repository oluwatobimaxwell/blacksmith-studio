"""`DraftRegistry` — each part Flow drafts, by its `FlowDraftPart`."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.drafts.base_draft import BaseDraft
from apps.sprints.services.exceptions import TaskMutationError


class DraftRegistry:
    _drafts: dict[str, BaseDraft] = {}

    @classmethod
    def register(cls, draft_class: type[BaseDraft]) -> type[BaseDraft]:
        cls._drafts[draft_class.part] = draft_class()
        return draft_class

    @classmethod
    def of(cls, part: str) -> BaseDraft:
        if part not in cls._drafts:
            raise TaskMutationError("Flow drafts only a ticket's intent and its spec.")
        return cls._drafts[part]

    @classmethod
    def all(cls) -> list[BaseDraft]:
        """Every part, in the order it is drafted."""
        return list(cls._drafts.values())
