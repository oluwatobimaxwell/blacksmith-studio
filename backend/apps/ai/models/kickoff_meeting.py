"""`KickoffMeeting` — the team's first project meeting.

One per KICKOFF conversation. Tracks which phase the meeting is in,
which path the project ended up taking (user-pitched vs. team-suggested),
who currently holds the floor, and the project shape the team agreed on.

The conversation's messages are the source of truth for what was said;
this row is the fast-query surface that the runner and prompt builders
read to decide who speaks next and what mode they should be in.
"""

from django.db import models

from utils.models import BaseModel

from apps.ai.models.conversation import Conversation


class KickoffPhase(models.TextChoices):
    OPENING = 'opening', 'Opening'
    DISCUSSION = 'discussion', 'Discussion'
    PLANNING = 'planning', 'Planning'
    SETUP_TASK = 'setup_task', 'Setup task'
    DONE = 'done', 'Done'


class KickoffStatus(models.TextChoices):
    ACTIVE = 'active', 'Active'
    TASK_ASSIGNED = 'task_assigned', 'Task assigned'
    PR_PENDING = 'pr_pending', 'PR pending'
    PR_MERGED = 'pr_merged', 'PR merged'
    DONE = 'done', 'Done'


class KickoffProjectPath(models.TextChoices):
    """Which path the project shape took during the meeting.

    `a` — the user came in with their own idea and the team built on it.
    `b` — the team suggested an idea the user picked up.
    """

    USER_PITCHED = 'a', 'User-pitched'
    TEAM_SUGGESTED = 'b', 'Team-suggested'
    UNDECIDED = 'undecided', 'Undecided'


class KickoffMeeting(BaseModel):
    conversation = models.OneToOneField(
        Conversation,
        on_delete=models.CASCADE,
        related_name='kickoff_meeting',
    )
    status = models.CharField(
        max_length=16,
        choices=KickoffStatus.choices,
        default=KickoffStatus.ACTIVE,
    )
    current_phase = models.CharField(
        max_length=16,
        choices=KickoffPhase.choices,
        default=KickoffPhase.OPENING,
    )
    project_path = models.CharField(
        max_length=16,
        choices=KickoffProjectPath.choices,
        default=KickoffProjectPath.UNDECIDED,
    )
    # Slug of the agent currently expected to speak. Empty when the
    # meeting is waiting on the user.
    current_speaker_slug = models.CharField(
        max_length=32, blank=True, default='',
    )
    # Shape of the project the team agreed on. Populated as the meeting
    # progresses; final values are what gets handed to Maya.
    project_name = models.CharField(max_length=200, blank=True, default='')
    project_description = models.TextField(blank=True, default='')

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['status']),
            models.Index(fields=['current_phase']),
        ]

    def __str__(self) -> str:
        return f'Kickoff meeting {self.pk} [{self.status} · {self.current_phase}]'
