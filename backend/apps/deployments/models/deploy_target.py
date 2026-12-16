"""`DeployTarget` — an environment a project's people made: named, typed, pointed at an infrastructure, and what it does
differently there."""

from __future__ import annotations

from django.db import models
from django.db.models.functions import Lower

from utils.models import BaseModel

from apps.deployments.enums import EnvironmentKind

__all__ = ['DeployTarget']


class DeployTarget(BaseModel):
    """Added, renamed and removed by them; its name is unique in its project. The project's deploys of a kind of
    environment go to the oldest of that type. `overrides` holds only what differs from the project's defaults, so a
    default changed later reaches every one that leaves it alone. Kept when it is pointed nowhere, so its overrides and
    variables wait for the next infrastructure."""

    setup = models.ForeignKey('deployments.DeploySetup', on_delete=models.CASCADE, related_name='targets')
    name = models.CharField(max_length=63)
    kind = models.CharField(max_length=16, choices=EnvironmentKind.choices)
    infrastructure = models.ForeignKey(
        'machines.Infrastructure', on_delete=models.SET_NULL, null=True, blank=True, related_name='targets',
    )
    overrides = models.JSONField(default=dict, blank=True)
    #: The branch its deploys take; empty is the repository's default branch. Not for feature environments, each of
    #: which deploys its own branch.
    branch = models.CharField(max_length=255, blank=True, default='')
    #: When a setting its running services only take on a redeploy last changed: its branch, Compose files, web
    #: services, replicas or resources.
    changed_at = models.DateTimeField(null=True, blank=True)
    #: How it ran when its project's members were last told, digested, so a server's report is pushed only when it
    #: changes what its pages show. Never read for how it runs now: `EnvironmentRuntime` works that out.
    health_digest = models.CharField(max_length=40, blank=True, default='')

    class Meta:
        ordering = ['created_at']
        constraints = [models.UniqueConstraint('setup', Lower('name'), name='deployments_target_name_unique')]

    def __str__(self) -> str:
        return f'DeployTarget({self.name}: {self.kind})'
