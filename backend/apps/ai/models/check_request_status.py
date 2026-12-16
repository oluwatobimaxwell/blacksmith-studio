from django.db import models

__all__ = ['CheckRequestStatus']


class CheckRequestStatus(models.TextChoices):
    OPEN = 'open', 'Open'
    ANSWERED = 'answered', 'Answered'
    EXPIRED = 'expired', 'Expired'
