"""`FlowWaitReason` — what a Flow ticket waits on a person for."""

from django.db import models

__all__ = ['FlowWaitReason']


class FlowWaitReason(models.TextChoices):
    QA = 'qa', 'Test cases to run'
    ACCEPT = 'accept', 'Ticket to accept'
    NEEDS_YOU = 'needs_you', 'Handed back by an agent'
