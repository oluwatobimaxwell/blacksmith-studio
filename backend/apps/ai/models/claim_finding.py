from django.db import models

__all__ = ['ClaimFinding']


class ClaimFinding(models.TextChoices):
    """What the checker found. The learner sees two outcomes, supported or
    not; contradicted and unsettled stay apart so measuring can tell a
    wrong claim from one nobody could check."""

    SUPPORTED = 'supported', 'Supported'
    CONTRADICTED = 'contradicted', 'Contradicted'
    UNSETTLED = 'unsettled', 'Unsettled'
