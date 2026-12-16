"""`Call` — one voice session, plus its participants and transcript.

Voice calls run over OpenAI Realtime (browser → api.openai.com); the
backend stays out of the audio path. But we keep our own record of
every call so the user has history: who joined, when, for how long,
and what was said.

The model is polymorphic on two axes:

  `kind`   one_to_one | group  — single agent vs multi-agent.
  `type`   instant | scheduled — created at join-time vs ahead of
           time. Scheduled calls live as a calendar entry first; the
           audio session only mints when someone joins. The same
           `type` field is the seam future Google Calendar sync
           hangs its `google_event_id` off.

Participants live in `CallParticipant` (one row per user OR agent),
mirroring `Conversation` / `ConversationParticipant`. Transcript
turns live in `CallTurn`, ordered by `created_at`.
"""

from django.conf import settings
from django.db import models

from apps.ai.agent_slugs import AgentSlug
from utils.models import BaseModel


class CallKind(models.TextChoices):
    ONE_TO_ONE = 'one_to_one', 'One-to-one'
    # Historical. Every call is now the user and one agent; rows
    # written before that keep the value.
    GROUP = 'group', 'Group'


class CallType(models.TextChoices):
    INSTANT = 'instant', 'Instant'
    SCHEDULED = 'scheduled', 'Scheduled'


class CallStatus(models.TextChoices):
    SCHEDULED = 'scheduled', 'Scheduled'      # only for type=scheduled
    IN_PROGRESS = 'in_progress', 'In progress'
    COMPLETED = 'completed', 'Completed'
    FAILED = 'failed', 'Failed'
    CANCELLED = 'cancelled', 'Cancelled'      # only for type=scheduled
    # A scheduled call whose start time has passed without anyone
    # joining. Set by a periodic sweep (the `expire_missed_meetings`
    # management command), not by user action.
    MISSED = 'missed', 'Missed'


class Call(BaseModel):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='calls',
    )
    # Nullable so a future workspace-level call surface (group with no
    # project) is supported without a schema change. Today the FE
    # always sends a project_id.
    project = models.ForeignKey(
        'projects.Project',
        on_delete=models.CASCADE,
        related_name='calls',
        null=True,
        blank=True,
    )
    # Who pays for a call with no project: the workspace a project-less conversation belongs to, such as a company
    # interviewing an applicant. With a project, the project's workspace pays and this stays empty.
    organization = models.ForeignKey(
        'organizations.Organization',
        on_delete=models.SET_NULL,
        related_name='calls',
        null=True,
        blank=True,
    )
    # Set when the call is scoped to a Conversation — today only group
    # meetings on channels use this, so the meeting endpoint can find
    # an in-progress Call for the same channel and dedupe re-POSTs
    # (StrictMode double-fire, refresh during a meeting). 1:1 calls
    # leave it null.
    conversation = models.ForeignKey(
        'ai.Conversation',
        on_delete=models.CASCADE,
        related_name='calls',
        null=True,
        blank=True,
    )
    kind = models.CharField(
        max_length=16,
        choices=CallKind.choices,
        default=CallKind.ONE_TO_ONE,
    )
    # Whether the call was scheduled ahead of time (calendar entry,
    # joined later) or instant (created at the moment someone joins).
    # Defaults to instant so existing 1:1 voice / channel-meeting
    # flows are unaffected.
    type = models.CharField(
        max_length=16,
        choices=CallType.choices,
        default=CallType.INSTANT,
    )
    # Free-text title, useful for group calls ("Sprint planning"). 1:1
    # calls leave it blank — the UI shows the agent's name instead.
    title = models.CharField(max_length=200, blank=True, default='')

    # When the audio session actually started — null for scheduled
    # calls until first join. Instant flows set this explicitly at
    # row creation (used to be `auto_now_add`).
    started_at = models.DateTimeField(null=True, blank=True)
    ended_at = models.DateTimeField(null=True, blank=True)
    duration_seconds = models.PositiveIntegerField(default=0)

    # Calendar slot for scheduled calls. `scheduled_at` is the planned
    # start; `scheduled_duration_minutes` is the planned length. Both
    # null for instant calls.
    scheduled_at = models.DateTimeField(null=True, blank=True)
    scheduled_duration_minutes = models.PositiveIntegerField(
        null=True, blank=True,
    )
    # IANA tz name (e.g. "Europe/Berlin"). Defaults to UTC so calendar
    # rendering never silently shifts.
    timezone = models.CharField(max_length=64, blank=True, default='UTC')

    status = models.CharField(
        max_length=16,
        choices=CallStatus.choices,
        default=CallStatus.IN_PROGRESS,
    )

    # Echo the model + voice the OpenAI session was created with — handy
    # for support / future analytics, and cheap to store.
    model = models.CharField(max_length=64, blank=True, default='')
    voice = models.CharField(max_length=32, blank=True, default='')

    # Cumulative token usage from OpenAI `response.done` events. The
    # four splits feed the token-based credit formula at finalize;
    # the two rollups (audio + text) are kept for existing dashboards.
    total_input_tokens = models.PositiveIntegerField(default=0)
    total_output_tokens = models.PositiveIntegerField(default=0)
    total_audio_input_tokens = models.PositiveIntegerField(default=0)
    total_audio_output_tokens = models.PositiveIntegerField(default=0)
    total_text_input_tokens = models.PositiveIntegerField(default=0)
    total_text_output_tokens = models.PositiveIntegerField(default=0)
    agenda = models.JSONField(default=dict, blank=True)
    # Set when a Call was created by the ceremonies module. Carries the
    # ceremony's kind so the post-meeting dispatcher knows which job to
    # fire on `end_meeting`. Blank for ad-hoc meetings.
    ceremony_kind = models.CharField(max_length=32, blank=True, default='')
    # Stamped after the post-call performance debrief task succeeds.
    # Distinct from "did the agent file any record_performance in-flow"
    # — a well-conducted call can produce in-flow signals AND still
    # benefit from the debrief catching what the agent missed.
    performance_debrief_at = models.DateTimeField(null=True, blank=True)
    # Stamped after the ceremony's post-meeting artifact-drafting job
    # completes successfully. Per-call, not per-artifact: one job-run
    # produces every artifact the meeting supports, so the stamp says
    # "we've run the drafting once" rather than tracking each output.
    ceremony_artifacts_drafted_at = models.DateTimeField(
        null=True, blank=True,
    )
    # Stamped after the post-meeting attendance check has run — either
    # it triggered the debrief (user attended) or it filed a no-show
    # signal. Lets the eta-scheduled task be safely retried if Celery
    # delivers twice.
    attendance_checked_at = models.DateTimeField(null=True, blank=True)
    # Stamped when the voice-credit debit lands. The idempotency guard
    # that keeps `MeetingEndService.end_meeting` a single settlement
    # site — a retry, a WS-disconnect after an explicit end, or any
    # future caller invokes the service without double-charging.
    credits_settled_at = models.DateTimeField(null=True, blank=True)
    google_event_id = models.CharField(max_length=120, blank=True, default='')
    google_calendar_id = models.CharField(max_length=120, blank=True, default='')
    google_meet_url = models.CharField(max_length=300, blank=True, default='')
    last_synced_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        # Ordered by row creation so scheduled rows with null
        # `started_at` still sort sensibly alongside instant rows.
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['user', '-created_at']),
            models.Index(fields=['project', '-created_at']),
            models.Index(fields=['type', 'status']),
            models.Index(fields=['scheduled_at']),
        ]

    def __str__(self) -> str:
        return f'{self.kind} call ({self.status})'

    @property
    def is_meeting(self) -> bool:
        """An agenda is what makes a call a meeting. Any other call, such as a
        tutoring call on its lesson, is not one."""
        return bool(((self.agenda or {}).get('title') or '').strip())

    def seated_agents(self):
        """Agent participants, in seating order. A call seats one; rows
        from before that may hold several, and the first seated was
        the one who led."""
        return self.participants.exclude(agent_slug='').order_by('created_at')

    @property
    def agent_slug(self) -> str:
        return (
            self.seated_agents().values_list('agent_slug', flat=True).first()
        ) or ''

    # The caller who started it may have no participant row.
    def has_participant(self, user) -> bool:
        return self.user_id == user.id or self.participants.filter(user=user).exists()

    async def ahas_participant(self, user) -> bool:
        return self.user_id == user.id or await self.participants.filter(user=user).aexists()

    def add_participants(
        self, *, participants: list[dict],
    ) -> list['CallParticipant']:
        """Add a batch of humans / agents to this call.

        Each entry is a dict with two keys:
          - `id` — user PK for humans, agent slug for agents
          - `is_agent` — bool

        Idempotent: a participant already on the call is returned
        as-is instead of raising on the row's unique constraint."""
        out: list['CallParticipant'] = []
        for entry in participants:
            ident = entry.get('id')
            if ident in (None, ''):
                raise ValueError(
                    'add_participants: every entry needs a non-empty '
                    '`id`.',
                )
            is_agent = bool(entry.get('is_agent'))
            if is_agent:
                row, _ = CallParticipant.objects.get_or_create(
                    call=self, agent_slug=str(ident),
                )
            else:
                row, _ = CallParticipant.objects.get_or_create(
                    call=self, user_id=ident,
                )
            out.append(row)
        return out


class CallParticipant(BaseModel):
    """A human user OR an agent in a call.

    Polymorphic via two nullable columns; exactly one of `user` or
    `agent_slug` is set, enforced by a DB CHECK constraint.
    """

    call = models.ForeignKey(
        Call,
        on_delete=models.CASCADE,
        related_name='participants',
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='call_memberships',
        null=True,
        blank=True,
    )
    agent_slug = models.CharField(
        max_length=64, choices=AgentSlug.choices, blank=True, default='',
    )

    class Meta:
        ordering = ['created_at']
        constraints = [
            models.CheckConstraint(
                condition=(
                    models.Q(user__isnull=False, agent_slug='')
                    | models.Q(user__isnull=True) & ~models.Q(agent_slug='')
                ),
                name='call_participant_is_user_xor_agent',
            ),
            models.UniqueConstraint(
                fields=['call', 'user'],
                condition=models.Q(user__isnull=False),
                name='unique_user_per_call',
            ),
            models.UniqueConstraint(
                fields=['call', 'agent_slug'],
                condition=~models.Q(agent_slug=''),
                name='unique_agent_per_call',
            ),
        ]
        indexes = [
            models.Index(fields=['agent_slug']),
        ]

    def __str__(self) -> str:
        return self.agent_slug or (self.user.email if self.user else 'unknown')

    @property
    def is_agent(self) -> bool:
        return bool(self.agent_slug)

    @property
    def is_human(self) -> bool:
        return self.user_id is not None


class CallTurnRole(models.TextChoices):
    USER = 'user', 'User'
    ASSISTANT = 'assistant', 'Assistant'


class CallTurn(BaseModel):
    """One transcribed turn in a call. Ordered by `created_at`.

    `speaker_agent_slug` lets group-call UIs render which agent said
    what; in a 1:1 call it always matches the call's sole agent
    participant and the UI can ignore it.
    """

    call = models.ForeignKey(
        Call,
        on_delete=models.CASCADE,
        related_name='turns',
    )
    role = models.CharField(max_length=16, choices=CallTurnRole.choices)
    text = models.TextField()
    speaker_agent_slug = models.CharField(
        max_length=64, choices=AgentSlug.choices, blank=True, default='',
    )

    class Meta:
        ordering = ['created_at']
        indexes = [
            models.Index(fields=['call', 'created_at']),
        ]

    def __str__(self) -> str:
        preview = self.text[:40].replace('\n', ' ')
        return f'{self.role}: {preview}'
