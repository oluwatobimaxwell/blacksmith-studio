from __future__ import annotations

from django.db import models

__all__ = ['DeployTrigger']


class DeployTrigger(models.TextChoices):
    #: Someone pressed Deploy.
    BUTTON = 'button', 'Deploy button'
    #: A merge into the environment's branch.
    MERGE = 'merge', 'Merge'
    #: A push to a branch already on a feature environment.
    PUSH = 'push', 'Push'
    #: The agent, in a chat, for someone who may deploy the branch.
    AGENT = 'agent', 'Agent'
