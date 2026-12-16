"""`ProjectScaffold` — starter code asked for without a road map.

An empty repository and no idea what to put in it is a fair place to
start, and until now it was the one start that got nothing: a road map
wrote a working Django and React project into your repository, and
choosing your own direction meant choosing an empty folder.

This is the road map's scaffold without the road map. It carries the
one thing that decision needs — how much of the stack to write — and
shares `ScaffoldRecord` with `Build`, so the state, the error and the
two transitions are written once and the runner reads one interface.

Separate from `Build` rather than a `Build` with no blueprint. A build
is a run down a road map: `BuildAdvancer` opens its sprints, the
catalogue counts it, a result says which road map it followed. A row
that answered "none" to all of that would be a second meaning for one
table, and every reader would have to learn which kind it was holding.
"""

from __future__ import annotations

from django.db import models

from apps.scaffolds.definition import ScaffoldDefinition
from apps.scaffolds.models.scaffold_record import ScaffoldRecord
from apps.scaffolds.starter import Starter

__all__ = ['ProjectScaffold']


class ProjectScaffold(ScaffoldRecord):
    project = models.OneToOneField(
        'projects.Project',
        on_delete=models.CASCADE,
        related_name='scaffold',
    )

    # `project_type`, `backend_framework`, `frontend_framework`, `scaffold_state` and
    # `scaffold_error` come from `ScaffoldRecord`, under the same names
    # a `Build` uses. The shape is required here rather than optional:
    # there is no road map behind it to fall back on, so a blank one
    # would be a request with no answer in it. The framework stays
    # optional, because a frontend-only scaffold has no backend to name.
    project_type = models.CharField(max_length=16)

    class Meta:
        # Where the rows were before this app held them.
        db_table = 'blueprints_projectscaffold'
        ordering = ['-created_at']

    def starter(self) -> Starter:
        return Starter(ScaffoldDefinition(project_types=(self.project_type,)))

    def __str__(self) -> str:
        stack = ' · '.join(
            part for part in (self.project_type, self.backend_framework, self.frontend_framework)
            if part
        )
        return f'{self.project_id} · {stack} [{self.scaffold_state}]'
