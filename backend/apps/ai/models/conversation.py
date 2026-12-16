"""`Conversation` — the container for messages, regardless of who is talking.

A conversation has a `kind`, an optional `project`, and zero or more
participants (humans or agents). All messages belong to a conversation;
agent activity is recorded as `AgentRun`s scoped to the conversation.

`CHANNEL` is the topic-bound, multi-agent flavour: created by the EM
at sprint start (or by the user via the New-channel UI), pinned to
one `topic` that keeps agents on-task, and lifecycled via `status`
(open → closed).
"""

from django.conf import settings
from django.db import models

from utils.models import BaseModel


class ConversationKind(models.TextChoices):
    ONE_TO_ONE = 'one_to_one', 'One-to-one'
    GROUP = 'group', 'Group'
    ONBOARDING = 'onboarding', 'Onboarding'
    KICKOFF = 'kickoff', 'Kickoff'
    CHANNEL = 'channel', 'Channel'
    GROWTH_REVIEW = 'growth_review', 'Growth review'
    TASK_CONTEXT = 'task_context', 'Task context'
    LEARN = 'learn', 'Learning'
    # The apprentice accounting for a ticket they just shipped. Its
    # own kind rather than a second `task_context` thread: both are
    # "about this ticket", they answer to different visibility rules,
    # and a single kind covering both makes every query that means one
    # of them ambiguous.
    WALKTHROUGH = 'walkthrough', 'Walkthrough'
    # A team planning a draft sprint with the EM, beside the studio board.
    # Shared by everybody planning that draft, not one per person.
    SPRINT_STUDIO = 'sprint_studio', 'Sprint studio'
    # Somebody writing one task with the EM, beside the task's page. A new task's thread is on its sprint and is the
    # writer's own; the task takes it over once it is saved.
    TASK_DOCUMENT = 'task_document', 'Task document'
    # Somebody writing one of the project's docs with the PM, beside its page. A new doc's thread is on the id its page
    # chose before the doc exists.
    DOC_DOCUMENT = 'doc_document', 'Doc document'
    # A recruiter and the technical recruiter talking about one job's
    # applicants. On the company's workspace, never on a project.
    HIRING = 'hiring', 'Hiring'
    # An applicant interviewed by the technical recruiter for a job's Interview stage. On the job's workspace, which
    # pays for it; only the applicant and she are in it.
    INTERVIEW = 'interview', 'Interview'
    # Somebody's chat with the teammate's Claude Code session on a project, not tied to a ticket (`ProjectSession`).
    PROJECT_SESSION = 'project_session', 'Project session'
    # An engineer defending their CV to the technical recruiter for a level. On the platform workspace, which never
    # charges it; only the engineer and she are in it.
    CALIBRATION = 'calibration', 'Verification interview'
    # One of a person's plain chats with the agent on a project, in the team app's panel beside its pages. A person has
    # several; each message says the page it was sent from.
    PROJECT_CHAT = 'project_chat', 'Project chat'


class ConversationStatus(models.TextChoices):
    OPEN = 'open', 'Open'
    CLOSED = 'closed', 'Closed'


class Conversation(BaseModel):
    kind = models.CharField(
        max_length=16, choices=ConversationKind.choices,
    )
    title = models.CharField(max_length=200, blank=True, default='')
    # `topic` is the channel's reason for existing — used both as the
    # human-visible focus line and injected into the agents' system
    # prompt so the conversation stays on-task. Blank for non-channel
    # kinds.
    topic = models.TextField(blank=True, default='')
    # Nullable because channels can span the workspace, not just a project.
    project = models.ForeignKey(
        'projects.Project',
        on_delete=models.CASCADE,
        related_name='conversations',
        null=True,
        blank=True,
    )
    # What this thread is *about*, when it is about one piece of work
    # rather than the project at large. A conversation with the EM about
    # sprint 3 and one about sprint 4 are different conversations, and
    # what separates them is this column — without it they are the same
    # kind, the same project and the same two participants, so
    # `get_or_create` would hand back whichever it found first.
    #
    # Real relations rather than an id smuggled into `title`: the
    # scoping is legible in a query, and the cascade takes the thread
    # away with the work it was about.
    sprint = models.ForeignKey(
        'sprints.Sprint',
        on_delete=models.CASCADE,
        related_name='conversations',
        null=True,
        blank=True,
    )
    # Also set on `task_context` conversations, which exist per task
    # rather than per project.
    task = models.ForeignKey(
        'sprints.Task',
        on_delete=models.CASCADE,
        related_name='context_conversations',
        null=True,
        blank=True,
    )
    # Set on a conversation with no project: the workspace that pays for
    # its turns.
    organization = models.ForeignKey(
        'organizations.Organization',
        on_delete=models.CASCADE,
        related_name='conversations',
        null=True,
        blank=True,
    )
    # Bumped whenever a new message lands so list views can sort by
    # recency without scanning the messages table.
    last_message_at = models.DateTimeField(null=True, blank=True)

    # Lifecycle. Closed channels reject new messages; the row stays
    # around so history reads still work.
    status = models.CharField(
        max_length=16,
        choices=ConversationStatus.choices,
        default=ConversationStatus.OPEN,
    )
    closed_at = models.DateTimeField(null=True, blank=True)

    # `created_by_user` is set when a real user (not the EM acting as
    # system) spun up the channel.
    created_by_user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        related_name='created_conversations',
        null=True,
        blank=True,
    )

    # Channels that are part of the seeded "template" — surfaced at the
    # top of the rail and protected from deletion. Pinned + default
    # are independent because user-created channels could become
    # pin-worthy later, but only default channels (system-seeded) are
    # protected from being removed.
    is_pinned = models.BooleanField(default=False)
    is_default = models.BooleanField(default=False)
    hidden = models.BooleanField(default=False)

    class Meta:
        ordering = ['-last_message_at', '-created_at']
        indexes = [
            models.Index(fields=['kind']),
            models.Index(fields=['project', '-last_message_at']),
            models.Index(fields=['status', 'kind']),
            models.Index(fields=['task', 'kind']),
        ]
        constraints = [
            # Prevent duplicate seeds: a project can't have two default
            # channels with the same title. Only enforced for the seed
            # channels — user-created channels are free to reuse names
            # (different projects, different rooms).
            models.UniqueConstraint(
                fields=['project', 'title'],
                condition=models.Q(is_default=True, kind='channel'),
                name='unique_default_channel_title_per_project',
            ),
        ]

    def __str__(self) -> str:
        if self.title:
            return f'{self.title} ({self.kind})'
        return f'{self.kind} conversation {self.pk}'

    @property
    def is_channel(self) -> bool:
        return self.kind == ConversationKind.CHANNEL

    @property
    def is_open(self) -> bool:
        return self.status == ConversationStatus.OPEN

    def has_participant(self, user) -> bool:
        return self.participants.filter(user=user).exists()

    async def ahas_participant(self, user) -> bool:
        return await self.participants.filter(user=user).aexists()
