from __future__ import annotations

from django.db.models import Q, QuerySet

from apps.sprints.models import Task


class BoardScope:
    """A delivery mode's board: the tickets it shows, and the order it shows them in."""

    def shown(self) -> Q:
        raise NotImplementedError

    def ordered(self, tasks: QuerySet[Task]) -> QuerySet[Task]:
        raise NotImplementedError
