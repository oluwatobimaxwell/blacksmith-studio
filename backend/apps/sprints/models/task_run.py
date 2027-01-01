"""`TaskRun` — one turn of a teammate's Claude Code session on a ticket.

The row a run is watched through. It carries where the work went
(branch, commit, pull request), how it ended, and the conversation
its output was written into — because the output is not stored here:
it is a message in the ticket's own thread, rewritten as the run
moves, which is what `InPlaceMessage` already does for every other
slow job on this product.

Keeping the log out of this table is the whole design. A run touches
a dozen files a second and a table of its steps would be a write per
step, a fan-out per step, and a second place the ticket's history
lives. The thread is already realtime, already readable, already the
surface the studio's panel becomes.

In `sprints` rather than `ai` because `sprints` already imports
`apps.ai.agent_slugs`, which is a leaf; the other direction would
close a cycle.
"""

from django.db import models

from apps.ai.agent_slugs import AgentSlug
from apps.sprints.models.run_phase import RunPhase
from apps.sprints.models.run_stop_reason import RunStopReason
from utils.models import BaseModel

from apps.sprints.models.task import Task
from apps.sprints.utils.enums import TaskRunKind


class TaskRunState(models.TextChoices):
    QUEUED = 'queued', 'Queued'
    RUNNING = 'running', 'Running'
    #: Wrote something, pushed it, and offered it.
    SUCCEEDED = 'succeeded', 'Succeeded'
    #: Ran to the end and changed nothing. Not a failure: a teammate
    #: that read the code and found the ticket already satisfied has
    #: done its job, and telling somebody it crashed would send them
    #: looking for a fault that is not there.
    NO_CHANGE = 'no_change', 'Nothing to change'
    #: Somebody stopped it. Distinct from `failed` because nothing is
    #: wrong: a reader watched a run go somewhere they did not want
    #: and took it away, and a `failed` row would send the next person
    #: looking for a fault instead of for the person who stopped it.
    CANCELLED = 'cancelled', 'Stopped'
    FAILED = 'failed', 'Failed'


#: The one ending nothing may write over.
#:
#: A stop takes the container away while the worker is still inside
#: its run, so the worker finds a dead stream and settles the row a
#: moment later — with `failed`, honestly enough, since from where it
#: stands something did break. This is what stops that arriving after
#: the fact and rewriting what happened.
FINAL_RUN_STATES: tuple[str, ...] = (TaskRunState.CANCELLED,)


#: A run that is still ours to finish. Anything else is history, and
#: a task may start another.
LIVE_RUN_STATES: tuple[str, ...] = (
    TaskRunState.QUEUED,
    TaskRunState.RUNNING,
)


class TaskRun(BaseModel):
    #: What the session is about: a ticket, or a project session, which is not tied to one. Exactly one is set.
    task = models.ForeignKey(
        Task,
        on_delete=models.CASCADE,
        related_name='runs',
        null=True,
        blank=True,
    )
    session = models.ForeignKey(
        'sprints.ProjectSession',
        on_delete=models.CASCADE,
        related_name='runs',
        null=True,
        blank=True,
    )
    #: The ticket's chat the run is a turn of, whose owner alone sees what it said and did. Null for a project
    #: session's.
    chat = models.ForeignKey('sprints.TaskChat', on_delete=models.SET_NULL, null=True, blank=True, related_name='runs')
    agent_slug = models.CharField(
        max_length=64,
        choices=AgentSlug.choices,
        blank=True,
        default='',
    )
    kind = models.CharField(
        max_length=16,
        choices=TaskRunKind.choices,
        default=TaskRunKind.TURN,
    )
    state = models.CharField(
        max_length=16,
        choices=TaskRunState.choices,
        default=TaskRunState.QUEUED,
    )
    # Where the output went. Nullable because the thread is opened by
    # the worker, and a run can be refused before it gets that far.
    conversation = models.ForeignKey(
        'ai.Conversation',
        on_delete=models.SET_NULL,
        related_name='task_runs',
        null=True,
        blank=True,
    )
    #: Where the run has got to, for the route diagram to draw.
    #:
    #: Kept on the row as well as broadcast, because a socket carries
    #: what happens next and a studio opened four minutes in has to
    #: start from somewhere. Blank before the run starts and on every
    #: run that ended — a finished run's position is its `state`, and
    #: a phase left behind would draw it as still going.
    phase = models.CharField(
        max_length=16,
        choices=RunPhase.CHOICES,
        blank=True,
        default='',
    )
    branch = models.CharField(max_length=200, blank=True, default='')
    commit_sha = models.CharField(max_length=40, blank=True, default='')
    pr_number = models.PositiveIntegerField(null=True, blank=True)
    # Why it ended the way it did, in the words somebody reads. Blank
    # on a run that worked.
    message = models.TextField(blank=True, default='')
    #: The agent's own account of the run: its closing summary, or, for a
    #: run cut short, the last things it said. What the next session on
    #: the ticket is told happened here.
    summary = models.TextField(blank=True, default='')
    #: What would unblock a run billing refused (`top_up`,
    #: `edit_budget`, `upgrade_plan`), so the page can offer it. Blank
    #: on every run billing did not stop.
    blocked_action = models.CharField(max_length=16, blank=True, default='')
    #: Which line of tries at a queued run is the live one. A freed
    #: machine starts a new line; the old one's next try finds it has
    #: been replaced and stops, so one run is never worked twice.
    attempt = models.CharField(max_length=32, blank=True, default='')
    started_at = models.DateTimeField(null=True, blank=True)
    ended_at = models.DateTimeField(null=True, blank=True)
    #: The last time its worker was heard from. A running run silent for
    #: long enough has lost its worker; see `DeadRuns`.
    last_seen_at = models.DateTimeField(null=True, blank=True)
    #: When its chat's owner asked the session to end; it ends on its own, or is ended for it. See `SessionEnding`.
    end_asked_at = models.DateTimeField(null=True, blank=True)
    #: Why it was ended other than by its own work; blank otherwise.
    stop_reason = models.CharField(max_length=16, choices=RunStopReason.choices, blank=True, default='')
    #: Its latest reply was refused by the model's provider (busy, down) rather than written by the agent: one that trying
    #: again may get past. Set as each reply ends.
    reply_refused = models.BooleanField(default=False)
    #: The connectors its session loaded when it started, each `{name, catalogue_key}`: what the agent can call now,
    #: whatever the project's settings have become since.
    connectors = models.JSONField(default=list, blank=True)
    #: The run this one carries on from, after that one's worker died. A
    #: continuation is not continued again.
    continues = models.ForeignKey(
        'self',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='continuations',
    )
    #: What Flow asked of the turn, from the message that started it (`TaskMessage.flow`, with its ticket's id): the
    #: stage, the agent's role in it and whether it only reports. Empty for a turn a person started. A turn Flow
    #: started works unattended, and its role is what a stage's tools check (`StageTurn`).
    flow = models.JSONField(default=dict, blank=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            # `DeadRuns` asks the running ones when each was last heard from.
            models.Index(fields=['state', 'last_seen_at']),
            models.Index(fields=['task', '-created_at']),
        ]
        constraints = [
            # One turn at a time per ticket: two at once would put two
            # sessions on one branch and bill twice.
            models.UniqueConstraint(
                fields=['task'],
                condition=models.Q(state__in=[TaskRunState.QUEUED, TaskRunState.RUNNING]),
                name='one_live_run_per_task',
            ),
            models.UniqueConstraint(
                fields=['session'],
                condition=models.Q(state__in=[TaskRunState.QUEUED, TaskRunState.RUNNING]),
                name='one_live_run_per_session',
            ),
            models.CheckConstraint(
                condition=models.Q(task__isnull=False, session__isnull=True)
                | models.Q(task__isnull=True, session__isnull=False),
                name='run_is_for_a_task_or_a_session',
            ),
        ]

    def __str__(self) -> str:
        return f'run {self.pk} on {self.task_id or self.session_id} [{self.state}]'

    @property
    def is_live(self) -> bool:
        return self.state in LIVE_RUN_STATES
