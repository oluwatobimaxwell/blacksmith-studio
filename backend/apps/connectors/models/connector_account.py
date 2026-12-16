"""`ConnectorAccount` — one member's own sign-in to a connector's service."""

from __future__ import annotations

from django.conf import settings
from django.db import models

from utils.models import BaseModel

__all__ = ['ConnectorAccount']


class ConnectorAccount(BaseModel):
    """Made when a member signs in to the service; a chat's agent calls the connector as its owner, with their token.
    Its tokens are sealed (`SecretBox`) and never leave the backend."""

    connector = models.ForeignKey('connectors.Connector', on_delete=models.CASCADE, related_name='accounts')
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='connector_accounts')
    sealed_access_token = models.TextField()
    sealed_refresh_token = models.TextField(blank=True, default='')
    #: When the access token stops working; null when the service did not say.
    expires_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=['connector', 'user'], name='connector_account_per_member')]

    def __str__(self) -> str:
        return f'{self.connector_id} for {self.user_id}'
