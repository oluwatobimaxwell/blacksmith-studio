"""`SprintManager` — sprints, never a project's backlog."""

from __future__ import annotations

from utils.models import SearchableManager

from apps.sprints.models.sprint_queryset import SprintQuerySet

__all__ = ['SprintManager']


class SprintManager(SearchableManager.from_queryset(SprintQuerySet)):
    """`Sprint.objects`: every sprint but a project's backlog. The
    backlog is a sprint row only so its tasks work like any other; to
    every list, count, "the running sprint", digest, ceremony and search
    it is not a sprint. `Sprint.with_backlog` includes it, for the
    places that reach a sprint through one of its tasks or by its id."""

    def get_queryset(self):
        return super().get_queryset().filter(is_backlog=False)
