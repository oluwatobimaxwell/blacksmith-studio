"""`Goal` — an outcome a Flow project's tickets work towards, carrying what a sprint's goal and brief carry.

It has no fixed length, and a ticket may belong to none. `from_sprint` is the sprint it was made from when the project
moved to Flow, so moving back restores that sprint.
"""

from django.conf import settings
from django.db import models

from apps.sprints.models.enums.goal_state import GoalState
from apps.sprints.models.sprint import Sprint
from utils.models import BaseModel


class Goal(BaseModel):
    project = models.ForeignKey('projects.Project', on_delete=models.CASCADE, related_name='goals')
    title = models.CharField(max_length=500)
    outcome = models.TextField(blank=True, default='')
    brief = models.TextField(blank=True, default='')
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='flow_goals',
    )
    order = models.PositiveIntegerField(default=0)
    target_date = models.DateField(null=True, blank=True)
    state = models.CharField(max_length=8, choices=GoalState.choices, default=GoalState.OPEN)
    closed_at = models.DateTimeField(null=True, blank=True)
    from_sprint = models.ForeignKey(
        Sprint,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='flow_goals',
    )

    class Meta:
        ordering = ['project', 'order', 'created_at']
        indexes = [models.Index(fields=['project', 'state'])]

    def __str__(self) -> str:
        return self.title
