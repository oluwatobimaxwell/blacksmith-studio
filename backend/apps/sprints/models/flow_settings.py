"""`FlowSettings` — one Flow project's own choices: a fixed number for any stage's limit, and automatic pulling.

A limit left empty is worked out from the team, as `FlowLimits` does.
"""

from django.conf import settings
from django.db import models

from utils.models import BaseModel


class FlowSettings(BaseModel):
    #: The most a fixed limit may be: more than any team's stage holds.
    MAX_LIMIT = 99

    project = models.OneToOneField('projects.Project', on_delete=models.CASCADE, related_name='flow_settings')
    plan_limit = models.PositiveSmallIntegerField(null=True, blank=True)
    specs_limit = models.PositiveSmallIntegerField(null=True, blank=True)
    build_limit = models.PositiveSmallIntegerField(null=True, blank=True)
    test_limit = models.PositiveSmallIntegerField(null=True, blank=True)
    deploy_limit = models.PositiveSmallIntegerField(null=True, blank=True)
    # Off by default: each run spends AI credit, and the developer is meant to work alongside it.
    auto_pull = models.BooleanField(default=False)
    #: Approving a ticket's intent moves it to Specs, and approving its spec moves it to Build, by themselves.
    advance_on_approval = models.BooleanField(default=True)
    switched_at = models.DateTimeField(null=True, blank=True)
    switched_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='+',
    )

    def __str__(self) -> str:
        return f'Flow settings for {self.project_id}'
