"""`Environment` — one place a project runs on its workspace's server: staging, production, or a feature branch."""

from __future__ import annotations

from django.db import models

from utils.models import BaseModel

from apps.deployments.enums import EnvironmentKind
from apps.deployments.models.environment_queryset import EnvironmentQuerySet

__all__ = ['Environment']


class Environment(BaseModel):
    project = models.ForeignKey('projects.Project', on_delete=models.CASCADE, related_name='environments')
    kind = models.CharField(max_length=16, choices=EnvironmentKind.choices)
    #: The branch it deploys; empty is the repository's default branch.
    branch = models.CharField(max_length=255, blank=True, default='')
    #: Its part of the address, `<label>.<server>.<domain>`, and its Compose project's name on the server.
    label = models.CharField(max_length=63)
    #: A feature environment's branch taken down: it serves nothing, and its next deploy opens it again, its data new.
    taken_down_at = models.DateTimeField(null=True, blank=True)

    objects = EnvironmentQuerySet.as_manager()

    class Meta:
        ordering = ['created_at']
        constraints = [
            models.UniqueConstraint(
                fields=['project', 'kind'],
                condition=models.Q(kind__in=[EnvironmentKind.STAGING, EnvironmentKind.PRODUCTION]),
                name='deployments_one_staging_and_production',
            ),
        ]

    @property
    def shown_name(self) -> str:
        """How a page names it: `Production`, `Staging`, or a feature environment's branch."""
        if self.kind == EnvironmentKind.FEATURE:
            return self.branch or self.label
        return self.get_kind_display()

    @property
    def is_up(self) -> bool:
        """Every one but a branch taken down, which serves nothing until it deploys again."""
        return self.taken_down_at is None
