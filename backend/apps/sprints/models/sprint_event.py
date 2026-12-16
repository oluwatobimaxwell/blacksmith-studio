"""`SprintEvent` — append-only audit log of every mutation on a sprint
or its tasks.

Written by `sprint_service` / `task_service` inside the same
transaction as the change. Captures *who* did the thing (user XOR
agent), *where* it came from (chat conversation, voice call, or
neither for HTTP-direct), and a JSON delta of what changed. Powers
a future "history" tab and gives the EM tool a way to summarise
recent activity without scraping individual rows.
"""

from django.db import models

from utils.models import ActorOwnedModel, BaseModel

from apps.sprints.models.sprint import Sprint
from apps.sprints.models.task import Task


class SprintEventAction(models.TextChoices):
    # Sprint lifecycle
    SPRINT_PLANNED = 'sprint_planned', 'Sprint planned'
    SPRINT_STARTED = 'sprint_started', 'Sprint started'
    SPRINT_COMPLETED = 'sprint_completed', 'Sprint completed'
    SPRINT_ARCHIVED = 'sprint_archived', 'Sprint archived'
    SPRINT_REOPENED = 'sprint_reopened', 'Sprint reopened'
    SPRINT_UPDATED = 'sprint_updated', 'Sprint updated'
    SPRINT_ACCEPTED = 'sprint_accepted', 'Sprint accepted'
    SPRINT_CHANGES_REQUESTED = 'sprint_changes_requested', 'Sprint changes requested'
    SPRINT_COMMITTED = 'sprint_committed', 'Sprint committed'
    # Membership
    MEMBER_ADDED = 'member_added', 'Member added'
    MEMBER_REMOVED = 'member_removed', 'Member removed'
    # Tasks
    TASK_CREATED = 'task_created', 'Task created'
    # Batched: emitted once when a planning agent drafts 1-N tasks via
    # `draft_sprint_tasks`. Payload carries the list of created task
    # ids so the FE can render skeletons in one render pass.
    TASKS_DRAFTED = 'tasks_drafted', 'Tasks drafted'
    # Batched: emitted once when a planner lands 1-N tasks that arrive
    # finished — full brief, `todo` from birth, nothing to enrich. Its
    # own action because "drafted" is a promise that a brief is still
    # coming, and the feed renders it as one.
    TASKS_CREATED = 'tasks_created', 'Tasks created'
    # Per-task: emitted after a Celery enricher fills in the brief and
    # flips the status from `draft` to `todo`.
    TASK_ENRICHED = 'task_enriched', 'Task enriched'
    # Per-task: emitted when enrichment fails after retries. Task
    # stays in `draft` with `enrichment_error` populated.
    TASK_ENRICHMENT_FAILED = 'task_enrichment_failed', 'Task enrichment failed'
    TASK_UPDATED = 'task_updated', 'Task updated'
    TASK_ASSIGNED = 'task_assigned', 'Task assigned'
    TASK_STATUS_CHANGED = 'task_status_changed', 'Task status changed'
    TASK_CARRIED_OVER = 'task_carried_over', 'Task carried over'
    TASK_DELETED = 'task_deleted', 'Task deleted'
    # Soft-delete: emitted when the user removes a task during a
    # sprint kickoff. The row stays but `archived_at` is stamped so
    # the rejection is auditable.
    TASK_ARCHIVED = 'task_archived', 'Task archived'
    # The inverse: pulled back out of the set-aside drawer onto the
    # board. Its own action rather than a bare status change, because
    # "this came back" is the fact a reader of the trail is after.
    TASK_RESTORED = 'task_restored', 'Task restored'
    # Staff opened a task ahead of its turn on a blueprint project.
    TASK_UNLOCKED = 'task_unlocked', 'Task unlocked early'
    # A teammate's run at writing the ticket. Two actions rather
    # than one with a status in the payload, because the feed reads
    # the action and a started run and a finished one are different
    # sentences.
    TASK_RUN_STARTED = 'task_run_started', 'Task run started'
    TASK_RUN_FINISHED = 'task_run_finished', 'Task run finished'
    # EM commentary
    EM_NOTE_SET = 'em_note_set', 'EM note set'
    FOCUS_SET = 'focus_set', 'Sprint focus set'
    BRIEF_SET = 'brief_set', 'Sprint brief set'


class SprintEvent(BaseModel, ActorOwnedModel):
    ACTOR_PREFIX = 'actor'
    ACTOR_USER_RELATED_NAME = 'sprint_events'

    sprint = models.ForeignKey(
        Sprint,
        on_delete=models.CASCADE,
        related_name='events',
    )
    # Nullable — sprint-level events (lifecycle, membership) leave it blank.
    task = models.ForeignKey(
        Task,
        on_delete=models.SET_NULL,
        related_name='events',
        null=True,
        blank=True,
    )

    action = models.CharField(max_length=32, choices=SprintEventAction.choices)

    # Provenance — which surface produced the event. Both nullable;
    # HTTP-direct mutations leave both blank.
    source_conversation = models.ForeignKey(
        'ai.Conversation',
        on_delete=models.SET_NULL,
        related_name='sprint_events',
        null=True,
        blank=True,
    )
    source_call = models.ForeignKey(
        'ai.Call',
        on_delete=models.SET_NULL,
        related_name='sprint_events',
        null=True,
        blank=True,
    )

    # JSON delta. Shape depends on `action`; service-layer writers
    # decide what to record (e.g. `{from: 'todo', to: 'in_progress'}`
    # for status changes, `{title, description, …}` for creates).
    payload = models.JSONField(default=dict, blank=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['sprint', '-created_at']),
            models.Index(fields=['task', '-created_at']),
            models.Index(fields=['actor_user', '-created_at']),
        ]

    def __str__(self) -> str:
        return f'{self.action} by {self.actor.display_name} on {self.sprint_id}'
