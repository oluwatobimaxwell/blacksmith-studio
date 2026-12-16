"""`StudioSettings` — how one developer likes their work studio in one workspace, in every ticket's studio there.

Per person and workspace rather than per ticket: it is how they want to work, and somebody who asked to be taught
should not have to ask again on the next ticket. Per workspace because the same person can be learning in a school's
workspace and shipping in their company's. A row exists once they have changed anything; until then the defaults
stand, read through `for_member`.
"""

from __future__ import annotations

from django.conf import settings
from django.db import models

from utils.models import BaseModel

from apps.users.models.working_style import WorkingStyle

__all__ = ['StudioSettings']


class StudioSettings(BaseModel):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='studio_settings')
    organization = models.ForeignKey(
        'organizations.Organization', on_delete=models.CASCADE, related_name='studio_settings',
    )
    working_style = models.CharField(max_length=16, choices=WorkingStyle.choices, default=WorkingStyle.BUILD)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=['user', 'organization'], name='users_studio_settings_one_per_workspace'),
        ]

    def __str__(self) -> str:
        return f'StudioSettings({self.user_id}, {self.organization_id}, {self.working_style})'

    @classmethod
    def for_member(cls, user, organization) -> 'StudioSettings':
        """Theirs in this workspace, or the defaults, unsaved, when they have never changed anything there."""
        if user is None or organization is None:
            return cls()
        return cls.objects.filter(user=user, organization=organization).first() or cls(user=user, organization=organization)
