"""`PreviewVariable` — an environment variable a project's people set.

Belongs to the project rather than its preview, so it can be set before
the first deploy and outlives a preview being removed. The value is kept
sealed; a sensitive one is never sent back to the browser.
"""

from __future__ import annotations

from django.conf import settings
from django.db import models

from utils.models import BaseModel
from utils.secret_box import SecretBox

from apps.previews.enums import VariableTarget

__all__ = ['PreviewVariable']


class PreviewVariable(BaseModel):
    project = models.ForeignKey(
        'projects.Project',
        on_delete=models.CASCADE,
        related_name='preview_variables',
    )
    target = models.CharField(max_length=16, choices=VariableTarget.choices)
    #: For a Compose variable: the environment it belongs to, or none when every environment shares it.
    environment = models.ForeignKey(
        'deployments.Environment', on_delete=models.CASCADE, null=True, blank=True, related_name='variables',
    )
    #: For a Compose variable: the deploy target it belongs to, between those every environment shares and an
    #: environment's own.
    deploy_target = models.ForeignKey(
        'deployments.DeployTarget', on_delete=models.CASCADE, null=True, blank=True, related_name='variables',
    )
    key = models.CharField(max_length=128)
    sealed_value = models.TextField()
    is_secret = models.BooleanField(default=False)
    updated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='+',
    )

    class Meta:
        ordering = ['target', 'key']
        constraints = [
            models.UniqueConstraint(
                fields=['project', 'target', 'key'], condition=models.Q(environment__isnull=True, deploy_target__isnull=True),
                name='previews_variable_unique_key',
            ),
            models.UniqueConstraint(
                fields=['deploy_target', 'key'], condition=models.Q(deploy_target__isnull=False),
                name='previews_variable_unique_target_key',
            ),
            models.UniqueConstraint(
                fields=['environment', 'key'], condition=models.Q(environment__isnull=False),
                name='previews_variable_unique_environment_key',
            ),
        ]

    def __str__(self) -> str:
        return f'PreviewVariable({self.target}:{self.key})'

    @property
    def value(self) -> str:
        return SecretBox.default().open(self.sealed_value)

    @value.setter
    def value(self, plain: str) -> None:
        self.sealed_value = SecretBox.default().seal(plain)
