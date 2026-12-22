"""`RaisedFrom` — the signal in production a Maintain ticket was raised from."""

from django.db import models

__all__ = ['RaisedFrom']


class RaisedFrom(models.TextChoices):
    SECURITY_FINDING = 'security_finding', 'Security finding'
    FAILED_DEPLOY = 'failed_deploy', 'Failed deploy'
    SERVICE_DOWN = 'service_down', 'Service down'
