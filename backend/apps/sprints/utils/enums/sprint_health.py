from django.db import models


class SprintHealth(models.TextChoices):
    NOT_STARTED = 'not_started', 'Not started'
    OFF_TRACK = 'off_track', 'Off track'
    AT_RISK = 'at_risk', 'At risk'
    ON_TRACK = 'on_track', 'On track'
