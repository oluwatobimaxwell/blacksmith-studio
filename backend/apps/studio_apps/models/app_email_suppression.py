"""`AppEmailSuppression` — an address that asked a workspace for no more email from its apps."""

from __future__ import annotations

from django.db import models

from utils.models import BaseModel

__all__ = ['AppEmailSuppression']


class AppEmailSuppression(BaseModel):
    """Kept per workspace, for all its apps: the email said which workspace sent it, and that is who they told to
    stop. Lower-cased, as `AppEmail` keeps its addresses."""

    organization = models.ForeignKey(
        'organizations.Organization', on_delete=models.CASCADE, related_name='app_email_suppressions'
    )
    address = models.EmailField()

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=['organization', 'address'], name='one_app_email_suppression_per_address')
        ]

    def __str__(self) -> str:
        return f'{self.organization_id}: {self.address}'
