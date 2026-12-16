"""`ProjectBriefing` — the EM's short read of where a project stands, written for whoever opens its home."""

from django.db import models

from apps.ai.agent_slugs import AgentSlug
from utils.models import BaseModel

from apps.projects.models.project import Project

__all__ = ['ProjectBriefing']


class ProjectBriefing(BaseModel):
    """A few sentences on the project right now: what shipped, what could cost the sprint its goal, and the one move
    that frees the most work. Written again when the last one has gone stale; the newest is the one shown."""

    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name='briefings')
    body = models.TextField()
    #: The facts the EM was given, kept so a reader of the row can check the words against them.
    facts = models.JSONField(default=dict, blank=True)
    generated_by_agent = models.CharField(max_length=64, choices=AgentSlug.choices)
    generated_by_model = models.CharField(max_length=64, blank=True, default='')

    class Meta:
        ordering = ['-created_at']
        indexes = [models.Index(fields=['project', '-created_at'])]

    def __str__(self) -> str:
        return f'{self.project.name} · briefing {self.created_at:%Y-%m-%d %H:%M}'
