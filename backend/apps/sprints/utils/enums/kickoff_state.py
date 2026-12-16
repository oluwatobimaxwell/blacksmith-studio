from django.db import models


class KickoffState(models.TextChoices):
    NONE = 'none', 'No kickoff'
    SCHEDULED = 'scheduled', 'Scheduled'
    HELD = 'held', 'Held'
    MISSED = 'missed', 'Missed'
