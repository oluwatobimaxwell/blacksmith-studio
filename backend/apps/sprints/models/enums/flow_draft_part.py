"""`FlowDraftPart` — what Flow's planning agent drafts on a ticket, and a person approves: its intent, then its spec."""

from django.db import models

__all__ = ['FlowDraftPart']


class FlowDraftPart(models.TextChoices):
    INTENT = 'intent', 'Intent'
    SPEC = 'spec', 'Spec'
