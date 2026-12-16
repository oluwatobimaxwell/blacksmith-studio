from __future__ import annotations

from datetime import timedelta
from typing import TYPE_CHECKING

from django.db import IntegrityError, transaction
from django.utils import timezone

from utils.codes import unique_code

from apps.sprints.models import Sprint, SprintStatus

if TYPE_CHECKING:
    from apps.projects.models import Project

__all__ = ['ProjectBacklog']


class ProjectBacklog:
    """A project's backlog: where its tasks wait for a sprint, and can be
    picked up from. One per project, made the first time it is asked
    for. A sprint row so its tasks work like any other, but it never
    starts or ends, and only `Sprint.with_backlog` returns it."""

    NAME = 'Backlog'
    CODE = 'BACKLOG'

    def for_project(self, project: Project) -> Sprint:
        existing = Sprint.with_backlog.filter(project=project, is_backlog=True).first()
        if existing is not None:
            return existing
        today = timezone.localdate()
        try:
            with transaction.atomic():
                return Sprint.with_backlog.create(
                    project=project,
                    is_backlog=True,
                    name=self.NAME,
                    code=unique_code(
                        self.CODE, exists=lambda code: Sprint.with_backlog.filter(project=project, code=code).exists(),
                    ),
                    # Sprints count from 1; the backlog is none of them.
                    number=0,
                    status=SprintStatus.PLANNED,
                    start_date=today,
                    end_date=today + timedelta(days=1),
                )
        except IntegrityError:
            # Made by somebody else in the same moment.
            return Sprint.with_backlog.get(project=project, is_backlog=True)
