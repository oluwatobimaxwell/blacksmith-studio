"""`SessionTicket` — a ticket handed to a codebase chat to work: one of the several a chat can hold.

Worked in the chat's own Claude Code session today. A ticket may later run in a sub-session of its own, a new Claude
Code session in the chat's sandbox, which this record will then name.
"""

from django.conf import settings
from django.db import models

from utils.models import BaseModel


class SessionTicket(BaseModel):
    session = models.ForeignKey('sprints.ProjectSession', on_delete=models.CASCADE, related_name='tickets')
    task = models.ForeignKey('sprints.Task', on_delete=models.CASCADE, related_name='sessions_worked_in')
    #: Who handed it to the chat.
    added_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, related_name='+')

    class Meta:
        ordering = ['created_at']
        constraints = [models.UniqueConstraint(fields=['session', 'task'], name='session_ticket_once')]

    def __str__(self) -> str:
        return f'ticket {self.task_id} in session {self.session_id}'
