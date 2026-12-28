"""`FlowRole` — the part an agent plays in a turn Flow started: one of a stage's own agents, the ticket's teammate
building it, or the chat's own agent reporting how a stage agent's part ended."""

from django.db import models

__all__ = ['FlowRole']


class FlowRole(models.TextChoices):
    PLANNER = 'planner', 'Planner'
    REVIEWER = 'reviewer', 'Reviewer'
    TESTER = 'tester', 'Tester'
    RELEASER = 'releaser', 'Releaser'
    TEAMMATE = 'teammate', 'Teammate'
