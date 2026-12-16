"""`ModelGrant` — one run's pass through the model gate."""

from __future__ import annotations

from django.conf import settings
from django.db import models

from apps.sandboxes.models.sandbox_grant_queryset import SandboxGrantQuerySet
from apps.sandboxes.models.sandbox_grant import SandboxGrant

__all__ = ['ModelGrant']


class ModelGrant(SandboxGrant):
    """What lets one run of a sandbox's agent reach the model, and who
    pays for what it sends.

    The container holds the grant, never the model credential. The gate
    holds the credential, attaches it to what it forwards, and writes a
    `ModelCall` for every answer. Whatever went through is billed to the
    grant's payer when the run closes it, so a program the agent started
    spends the run's money, on the run's bill, and nothing after it.
    """

    sandbox = models.ForeignKey(
        'sandboxes.Sandbox', on_delete=models.CASCADE, related_name='model_grants',
    )
    #: Who the usage is attributed to. The payer is the sandbox's
    #: project's organisation; nobody here on the unattended paths.
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name='+',
    )
    #: The heading the run is billed under (`Spend.IMPLEMENT`, …).
    usage_kind = models.CharField(max_length=64, blank=True, default='')
    #: The ticket run the grant is for, so usage billed after the run has
    #: gone still lands on that run.
    task_run = models.ForeignKey(
        'sprints.TaskRun', null=True, blank=True, on_delete=models.SET_NULL, related_name='+',
    )

    objects = SandboxGrantQuerySet.as_manager()

    def __str__(self) -> str:
        return f'model → {self.sandbox_id}'

    @property
    def is_live(self) -> bool:
        return super().is_live and self.sandbox.is_live
