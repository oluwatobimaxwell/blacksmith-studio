from __future__ import annotations

from django.conf import settings
from django.db import models

from apps.organizations.enums import OrganizationKind
from utils.models import BaseModel

__all__ = ['TrialGrant']


class TrialGrant(BaseModel):
    """A person has had the free trial of a kind of workspace. One per person
    per kind: every workspace of that kind they make after it starts without
    one."""

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='trial_grants')
    #: The kind of workspace the trial went to.
    kind = models.CharField(max_length=20, choices=OrganizationKind.choices)
    #: The workspace the trial went to; kept when it is deleted.
    organization = models.ForeignKey(
        'organizations.Organization', null=True, blank=True, on_delete=models.SET_NULL, related_name='+',
    )

    class Meta:
        constraints = [models.UniqueConstraint(fields=['user', 'kind'], name='billing_trialgrant_once_per_user_kind')]

    def __str__(self) -> str:
        return f'{self.user_id}: {self.kind} trial'

    @classmethod
    def kinds_had(cls, user) -> list[str]:
        """The kinds of workspace whose trial the person has had."""
        return list(cls.objects.filter(user=user).values_list('kind', flat=True))
