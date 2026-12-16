"""`Sprint` — a time-boxed cycle of work on a project.

A sprint starts life as `planned` (the EM agent drafted it with the
user), transitions to `active` when the team kicks it off, and ends
in `completed` (worked through) or `archived` (shelved). A sprint the
planner proposed also waits to be *accepted* — read and agreed by the
owner or a manager — before its tickets are written or it can start;
see `accepted_at`. Only one
`active` sprint per project — enforced at the DB level so the
constraint can't drift between the HTTP and agent surfaces.

The `number` is per-project, monotonically increasing, never reused.
Lifecycle timestamps (`started_at`, `completed_at`, `archived_at`)
are written by `sprint_service` transitions, never by the user
directly, so the audit log in `SprintEvent` is the source of truth
for "when did this happen and who did it."
"""

from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator, RegexValidator
from django.db import models
from django.utils import timezone

from apps.ai.agent_slugs import AgentSlug
from utils.models import BaseModel, SearchableManager, SearchableModel

from apps.sprints.models.sprint_manager import SprintManager
from apps.sprints.models.sprint_queryset import SprintQuerySet


class SprintStatus(models.TextChoices):
    # Being planned in the sprint plan: shown nowhere else until committed.
    DRAFT = 'draft', 'Draft'
    PLANNED = 'planned', 'Planned'
    ACTIVE = 'active', 'Active'
    COMPLETED = 'completed', 'Completed'
    ARCHIVED = 'archived', 'Archived'


# Sprint codes are the stable handle that prefixes every task code
# (`TXN` → `TXN-001`). Uppercase starting letter, then 1–11 chars of
# uppercase letters / digits / underscores. No hyphens — the hyphen
# is reserved as the separator inside task codes.
SPRINT_CODE_REGEX = r'^[A-Z][A-Z0-9_]{1,11}$'
SPRINT_CODE_VALIDATOR = RegexValidator(
    SPRINT_CODE_REGEX,
    message='Sprint code must be 2-12 uppercase letters/digits/underscores starting with a letter.',
)


class Sprint(BaseModel, SearchableModel):
    SEARCH_TEXT_FIELDS = ['name', 'goal', 'brief']

    objects = SprintManager()
    with_backlog = SearchableManager.from_queryset(SprintQuerySet)()

    project = models.ForeignKey(
        'projects.Project',
        on_delete=models.CASCADE,
        related_name='sprints',
    )
    # Per-project, monotonically increasing. Assigned by sprint_service
    # on create as `max(number) + 1`. Stable across re-orderings; the
    # FE renders "Sprint {number}" as the eyebrow.
    number = models.PositiveIntegerField()

    # Short stable identifier — prefixes every task in the sprint.
    # Required by the API + service layer; blank allowed at the
    # column level so the field can be added without a data backfill.
    # Immutable after creation (changing it would orphan existing
    # task codes). Validated against `SPRINT_CODE_REGEX`.
    code = models.CharField(
        max_length=12,
        blank=True,
        default='',
        validators=[SPRINT_CODE_VALIDATOR],
    )

    # Counter for the next task ordinal — only ever grows, even when
    # tasks are deleted. Keeps task codes stable so links / branches /
    # PR titles never collide with reused numbers.
    next_task_number = models.PositiveIntegerField(default=1)

    name = models.CharField(max_length=200)

    # `goal` is the one-line framing rendered as the header subtitle.
    # `brief` is the long-form requirements doc the EM writes after the
    # sprint is planned but before tasks land — it anchors what "done"
    # means at the sprint level so every task brief that follows can
    # point at it. Goal → brief → task briefs is the explicit chain.
    goal = models.TextField(blank=True, default='')
    brief = models.TextField(blank=True, default='')
    brief_set_by_agent = models.CharField(
        max_length=64,
        choices=AgentSlug.choices,
        blank=True,
        default='',
    )
    brief_set_at = models.DateTimeField(null=True, blank=True)

    # The user's L1→L5 arc level at sprint planning time — same
    # progression rail rendered by `LevelArc` on the project page.
    # Snapshotted from `project.level` on creation by
    # `sprint_service.create_sprint`; the EM agent can override it for
    # stretch sprints. Frozen after creation so the historical record
    # stays honest if the user advances mid-cycle.
    level = models.PositiveSmallIntegerField(
        default=1,
        validators=[MinValueValidator(1), MaxValueValidator(5)],
    )

    status = models.CharField(
        max_length=16,
        choices=SprintStatus.choices,
        default=SprintStatus.PLANNED,
    )

    start_date = models.DateField()
    end_date = models.DateField()

    # The project's backlog: where its tasks wait for a sprint, and can
    # be worked from. At most one per project, made by `ProjectBacklog`.
    # It never starts or ends, and `Sprint.objects` never returns it.
    is_backlog = models.BooleanField(default=False)

    # Lifecycle stamps — written by sprint_service transitions only.
    started_at = models.DateTimeField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    archived_at = models.DateTimeField(null=True, blank=True)

    # Convenience link to the sprint-kickoff Call scheduled at sprint
    # creation. Avoids scanning every Call by (project, ceremony_kind)
    # when the FE wants to surface "your next kickoff."
    kickoff_call = models.ForeignKey(
        'ai.Call',
        on_delete=models.SET_NULL,
        related_name='kickoff_for_sprints',
        null=True,
        blank=True,
    )

    # Parallel link for the sprint-retro Call that closes the sprint
    # out. Auto-scheduled by the planning services alongside the
    # kickoff so both ceremonies land on the calendar the moment the
    # sprint exists, not when the user remembers to book them.
    retro_call = models.ForeignKey(
        'ai.Call',
        on_delete=models.SET_NULL,
        related_name='retro_for_sprints',
        null=True,
        blank=True,
    )

    created_by_user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        related_name='created_sprints',
        null=True,
        blank=True,
    )

    # When the sprint was accepted, and by whom. Empty means it is
    # waiting: the planner proposed it and nobody has agreed to it yet,
    # so its tickets are not written and it cannot start. Every sprint
    # is accepted before either — the planner's by a person, through
    # `SprintAcceptanceService`, and any other by whoever created it
    # (`SprintService.create_sprint` makes the caller say which).
    #
    # The column defaults to now so a row written outside that service
    # is not left waiting on an acceptance nothing will ask for.
    accepted_at = models.DateTimeField(
        null=True, blank=True, default=timezone.now,
    )
    accepted_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        related_name='accepted_sprints',
        null=True,
        blank=True,
    )

    # The brief agreed in `#planning` that this sprint was opened from.
    # The sprint's own `brief` is the planner's rewrite of it, and the
    # ticket planner is held to the agreed words — which it can only
    # read at acceptance, minutes or days later, through this link.
    planning_brief = models.ForeignKey(
        'ai.SprintPlanningBrief',
        on_delete=models.SET_NULL,
        related_name='sprints',
        null=True,
        blank=True,
    )

    # EM commentary on the sprint. Single field — the EM overwrites
    # when she wants to revise. Promote to a separate model if revision
    # history ever matters; today the FE only renders the latest text.
    em_note = models.TextField(blank=True, default='')
    em_note_set_by_agent = models.CharField(
        max_length=64,
        choices=AgentSlug.choices,
        blank=True,
        default='',
    )
    em_note_set_at = models.DateTimeField(null=True, blank=True)

    # Single competency the EM nominates as this sprint's growth focus.
    # Stored as a rubric slug — validated against the rubric at the
    # service layer, not via a DB FK (the rubric is code, not a table).
    focus_competency_slug = models.CharField(
        max_length=64, blank=True, default='',
    )
    focus_set_by_agent = models.CharField(
        max_length=64,
        choices=AgentSlug.choices,
        blank=True,
        default='',
    )
    focus_set_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['-start_date', '-number']
        indexes = [
            models.Index(fields=['project', 'status']),
            models.Index(fields=['project', '-start_date']),
        ]
        constraints = [
            models.UniqueConstraint(
                fields=['project', 'number'],
                name='unique_sprint_number_per_project',
            ),
            models.UniqueConstraint(
                fields=['project', 'code'],
                condition=~models.Q(code=''),
                name='unique_sprint_code_per_project',
            ),
            models.CheckConstraint(
                condition=models.Q(start_date__lt=models.F('end_date')),
                name='sprint_start_before_end',
            ),
            models.UniqueConstraint(
                fields=['project'],
                condition=models.Q(is_backlog=True),
                name='one_backlog_per_project',
            ),
        ]

    def __str__(self) -> str:
        return f'Sprint {self.number} · {self.name} [{self.status}]'

    @property
    def takes_work(self) -> bool:
        """Its tasks can be worked now: it is running, or it is the
        backlog, whose tasks are picked up where they wait."""
        return self.status == SprintStatus.ACTIVE or self.is_backlog

    @property
    def takes_new_tasks(self) -> bool:
        """A ticket may be put here, written or moved: the backlog, the sprint running, or one still to come."""
        return self.is_backlog or self.status in (SprintStatus.PLANNED, SprintStatus.ACTIVE)

    @classmethod
    def of_project(cls, project, sprint_id) -> 'Sprint | None':
        """One of `project`'s sprints by id, the backlog among them; None for anything else."""
        return cls.with_backlog.filter(project=project, pk=sprint_id).first()

    @staticmethod
    def takes_work_q(prefix: str = '') -> models.Q:
        """`takes_work` as a filter, through `prefix` (`'sprint__'` from a task)."""
        return models.Q(**{f'{prefix}status': SprintStatus.ACTIVE}) | models.Q(**{f'{prefix}is_backlog': True})

    def ordered_tasks(self):
        """Its tasks in board order."""
        return self.tasks.order_by('order', 'created_at')

    def stamp_completed(self, at=None) -> None:
        """Set `completed_at`, refusing a moment that has not happened.
        The road map reads a step as done from this stamp alone, so a
        future one would show work as finished before it is."""
        from django.utils import timezone

        from apps.sprints.services.exceptions import SprintTransitionError

        now = timezone.now()
        at = at or now
        if at > now:
            raise SprintTransitionError(
                f'Sprint {self.number} cannot be completed in the future.',
            )
        self.completed_at = at

    @property
    def awaiting_acceptance(self) -> bool:
        return self.accepted_at is None

    @property
    def is_locked(self) -> bool:
        """On a blueprint project a sprint's work opens once the road reaches
        its stage: every stop before it done, its own kickoff held."""
        if self.status in (SprintStatus.COMPLETED, SprintStatus.ARCHIVED):
            return False
        from apps.sprints.services.journey import BlueprintJourney
        from apps.sprints.utils.enums import JourneyStopKind

        journey = BlueprintJourney.of(self.project)
        return bool(journey and journey.is_locked(self.pk, JourneyStopKind.STAGE))

    @property
    def is_preview(self) -> bool:
        """Locked, but open to read: the road is at its kickoff, so its brief
        and tasks can be looked over before and during the meeting. Its work
        opens once the kickoff is held."""
        if self.status in (SprintStatus.COMPLETED, SprintStatus.ARCHIVED):
            return False
        from apps.sprints.services.journey import BlueprintJourney

        journey = BlueprintJourney.of(self.project)
        return bool(journey and journey.is_previewing(self.pk))

    @property
    def is_overdue(self) -> bool:
        """Active sprint whose end_date has gone by. Computed on read;
        the row stays `active` until someone explicitly completes it."""
        if self.status != SprintStatus.ACTIVE:
            return False
        from django.utils import timezone
        return self.end_date < timezone.now().date()

    # ── stats ─────────────────────────────────────────────────────────

    #: Keys returned by `task_stats()` — kept in sync with the names the
    #: `SprintViewSet` queryset annotates (`_count_<key>`) so list
    #: requests stay flat (no N+1) while detail / action requests fall
    #: back to a single aggregate query.
    _STAT_KEYS = (
        'total', 'draft', 'todo', 'in_progress', 'in_review', 'walkthrough',
        'qa', 'design_review', 'blocked', 'completed', 'cancelled',
    )

    def task_stats(self) -> dict[str, int]:
        """Per-status task breakdown — one key per `_STAT_KEYS`.

        `walkthrough` is reported separately rather than folded into
        `in_review`, even though the two share a board lane: a count
        is data, and a reader asking how much work is waiting on a
        review is not asking how much is waiting on a conversation.

        `draft` counts tickets set aside from the board — off
        `BOARD_STATUSES`, so they appear in `total` without appearing
        in any lane. They used to be the sign that a brief was still
        being written; tickets arrive finished now, so a draft is one
        somebody chose to hold back.

        Prefers queryset-annotated counts (`_count_<key>` set by
        `SprintViewSet.get_queryset`) so list pages stay free of N+1
        lookups; falls back to a single aggregate query when accessed
        outside a list context (detail responses, action endpoints,
        agent tools).
        """
        annotated = {key: getattr(self, f'_count_{key}', None) for key in self._STAT_KEYS}
        if all(v is not None for v in annotated.values()):
            return annotated  # type: ignore[return-value]

        # Lazy import: Task imports Sprint at module load.
        from django.db.models import Count, Q

        from apps.sprints.models.task import TaskStatus

        return self.tasks.aggregate(
            total=Count('id'),
            draft=Count('id', filter=Q(status=TaskStatus.DRAFT)),
            todo=Count('id', filter=Q(status=TaskStatus.TODO)),
            in_progress=Count('id', filter=Q(status=TaskStatus.IN_PROGRESS)),
            in_review=Count('id', filter=Q(status=TaskStatus.IN_REVIEW)),
            walkthrough=Count('id', filter=Q(status=TaskStatus.WALKTHROUGH)),
            qa=Count('id', filter=Q(status=TaskStatus.QA)),
            design_review=Count('id', filter=Q(status=TaskStatus.DESIGN_REVIEW)),
            blocked=Count('id', filter=Q(status=TaskStatus.BLOCKED)),
            completed=Count('id', filter=Q(status=TaskStatus.DONE)),
            cancelled=Count('id', filter=Q(status=TaskStatus.CANCELLED)),
        )
