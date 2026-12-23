"""`FlowWaitReason` — what a Flow ticket waits on a person for."""

from django.db import models

__all__ = ['FlowWaitReason']


class FlowWaitReason(models.TextChoices):
    QA = 'qa', 'Test cases to run'
    DESIGN_REVIEW = 'design_review', 'Design to review'
    ACCEPT = 'accept', 'Ticket to accept'
