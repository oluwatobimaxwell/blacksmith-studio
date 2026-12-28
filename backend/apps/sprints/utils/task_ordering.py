"""`TaskOrdering` — the order a sprint's tickets are listed in."""

from __future__ import annotations

from django.db.models import Case, IntegerField, QuerySet, Value, When

from apps.sprints.models import Task, TaskStatus

__all__ = ['TaskOrdering']


class TaskOrdering:
    """By workflow position, then the board's own order, then age, so the
    endpoint and the socket list a sprint's tickets the same way and no
    consumer has to sort them again."""

    #: `blocked` shares in-progress's slot and `walkthrough` in-review's:
    #: that is the lane each renders in.
    WEIGHT = Case(
        When(status=TaskStatus.TODO, then=Value(0)),
        When(status=TaskStatus.IN_PROGRESS, then=Value(1)),
        When(status=TaskStatus.BLOCKED, then=Value(1)),
        When(status=TaskStatus.IN_REVIEW, then=Value(2)),
        When(status=TaskStatus.WALKTHROUGH, then=Value(2)),
        When(status=TaskStatus.QA, then=Value(3)),
        When(status=TaskStatus.DESIGN_REVIEW, then=Value(4)),
        When(status=TaskStatus.DONE, then=Value(5)),
        # A Flow board's columns, in the order work moves through them.
        When(status=TaskStatus.BACKLOG, then=Value(10)),
        When(status=TaskStatus.PLAN, then=Value(11)),
        When(status=TaskStatus.SPECS, then=Value(12)),
        When(status=TaskStatus.BUILD, then=Value(13)),
        When(status=TaskStatus.REVIEW, then=Value(14)),
        When(status=TaskStatus.TEST, then=Value(15)),
        When(status=TaskStatus.DEPLOY, then=Value(16)),
        When(status=TaskStatus.MAINTAIN, then=Value(17)),
        When(status=TaskStatus.CANCELLED, then=Value(6)),
        default=Value(99),
        output_field=IntegerField(),
    )

    @classmethod
    def ordered(cls, tasks: QuerySet[Task]) -> QuerySet[Task]:
        return tasks.annotate(_status_weight=cls.WEIGHT).order_by('sprint', '_status_weight', 'order', 'created_at')
