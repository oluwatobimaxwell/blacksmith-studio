"""The stages a project moves through after it is created."""

from django.db import models


class NextStep(models.TextChoices):
    FIRST_CONVERSATION = 'first_conversation', 'First conversation'
    PLAN_REVIEW = 'plan_review', 'Plan to review'
    FIRST_SPRINT = 'first_sprint', 'First sprint'
    # Not in the first cut of the stages: without it, a project whose
    # last sprint closed reads the same as one that never ran one, and
    # "Start your first sprint" would be offered on sprint five.
    BETWEEN_SPRINTS = 'between_sprints', 'Between sprints'
    SPRINT_RUNNING = 'sprint_running', 'Sprint running'
