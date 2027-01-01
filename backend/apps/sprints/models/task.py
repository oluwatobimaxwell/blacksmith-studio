"""`Task` — a single unit of work inside a sprint.

Tasks belong to exactly one sprint and move through a small
status machine (`todo → in_progress → in_review → done`, with
`blocked` as a side-track from any state and `cancelled` as a
reversible exit from any of them). `in_review` covers the
PR-up-awaiting-approval phase — distinct from `in_progress` (still
being coded) and `done` (merged / shipped).

The two assignee columns used to be exclusive, the same user-XOR-agent
shape `SprintMember` and `ConversationParticipant` still hold. They are
not any more, because a ticket can now carry a person who is
accountable for it *and* an agent doing the work — see `owner` and
`teammate` below. Every combination is legal, including neither, which
is what unassigned means.

`order` is a sparse integer (`(max + 1) * 1000` on insert) so
reorders don't have to renumber siblings — leaves room for "drop
this task between two others" later without a migration.
"""

from django.conf import settings
from django.db import models

from apps.ai.agent_slugs import AgentSlug
from apps.sprints.models.enums.raised_from import RaisedFrom
from apps.sprints.models.sprint import Sprint
from utils.models import (
    ActorOwnedModel,
    BaseModel,
    SearchableModel,
    TeamMate,
)


class TaskStatus(models.TextChoices):
    # `draft` is the pre-enrichment state: a planning agent has named
    # the ticket but the full PM brief hasn't been written yet. A
    # Celery enricher rewrites the description, sets priority /
    # assignee, then transitions the task into `todo`. The FE shows
    # drafts as skeletons that stream in their real content.
    DRAFT = 'draft', 'Draft'
    TODO = 'todo', 'To do'
    IN_PROGRESS = 'in_progress', 'In progress'
    IN_REVIEW = 'in_review', 'In review'
    # Between review and done: the PR passed, and the apprentice has
    # still to talk through what they built. Lars closes it, and only
    # then does the ticket reach `done` — so this is an open state, not
    # a decorative one, and a sprint cannot complete while work sits
    # here. Only reachable on projects that have walkthrough turned on.
    WALKTHROUGH = 'walkthrough', 'Walkthrough'
    # After an approved review, on a teammate's ticket that QA applies to:
    # a person runs its test cases. `TaskStageRouter` moves tickets in and on.
    QA = 'qa', 'QA'
    # After QA, on a ticket that needs it: a person approves how the change
    # looks. The ticket waits here, approved, for its owner to accept it.
    DESIGN_REVIEW = 'design_review', 'Design review'
    BLOCKED = 'blocked', 'Blocked'
    DONE = 'done', 'Done'
    # Work that was dropped rather than finished. Reversible — moving
    # it back to `todo` is an ordinary transition — so cancelling is
    # the safe action and deleting is the destructive one. Off the
    # board by default; still readable through the status filter.
    CANCELLED = 'cancelled', 'Cancelled'

    # Flow's own statuses, one per stage: only a Flow project's tickets
    # use them, and a Flow ticket uses no other but draft, done and
    # cancelled (`FlowStages`). Backlog: not planned yet. Plan: the
    # intent is written. Specs: the spec is written. Build: the code is
    # written. Review: the code review and CI run on the pull request.
    # Test: the test cases are run on the reviewed code.
    # Deploy: the design review, then the owner accepts and merges.
    # Maintain: raised by a watcher from a problem in production,
    # waiting to be triaged.
    BACKLOG = 'backlog', 'Backlog'
    PLAN = 'plan', 'Plan'
    SPECS = 'specs', 'Specs'
    BUILD = 'build', 'Build'
    REVIEW = 'review', 'Review'
    TEST = 'test', 'Test'
    DEPLOY = 'deploy', 'Deploy'
    MAINTAIN = 'maintain', 'Maintain'


# What the board shows: the four kanban lanes, plus `blocked`, which
# has no lane of its own and renders inside In progress. Stuck work is
# the work most worth seeing, so it stays on the board.
#
# Defined as the allow-list rather than as its complement because the
# two surfaces have to partition every task between them. Expressed as
# two exclusion lists they did not: a `draft` that was never archived
# matched neither the board's filter nor the set-aside drawer's, so it
# existed on no surface at all and nothing in the UI could reach it.
BOARD_STATUSES: tuple[str, ...] = (
    TaskStatus.TODO,
    TaskStatus.IN_PROGRESS,
    TaskStatus.IN_REVIEW,
    # Renders inside the In review lane rather than claiming a column
    # of its own — most tickets pass through it in minutes, and a
    # fifth lane costs the board real width for a state nobody sits
    # in. On the board it must still be *somewhere*: a status that is
    # on neither the board nor the set-aside drawer exists on no
    # surface at all.
    TaskStatus.WALKTHROUGH,
    # Lanes of their own, after review, on the projects that run them.
    TaskStatus.QA,
    TaskStatus.DESIGN_REVIEW,
    TaskStatus.BLOCKED,
    TaskStatus.DONE,
    # A Flow board's own columns; a sprint's tickets never reach them.
    TaskStatus.BACKLOG,
    TaskStatus.PLAN,
    TaskStatus.SPECS,
    TaskStatus.BUILD,
    TaskStatus.REVIEW,
    TaskStatus.TEST,
    TaskStatus.DEPLOY,
    TaskStatus.MAINTAIN,
)

# Everything the board doesn't show, which is exactly what set-aside
# does. `draft` is a proposal that hasn't been accepted into the
# sprint; `cancelled` is work deliberately put down. Both stay
# reachable by an explicit `?status=` filter, and both can be restored.
OFF_BOARD_STATUSES: tuple[str, ...] = tuple(status for status in TaskStatus.values if status not in BOARD_STATUSES)

# Terminal states — work that is no longer outstanding, whether it
# landed or was set down. Anything counting "open" or "remaining"
# work must exclude both; excluding only `done` reads a cancelled
# task as still owed, which shows up as phantom carry-over, inflated
# overdue counts, and sprints that can never reach 100%.
CLOSED_STATUSES: tuple[str, ...] = (
    TaskStatus.DONE,
    TaskStatus.CANCELLED,
)

# Someone is on it now: started, and neither finished nor set down.
UNDERWAY_STATUSES: tuple[str, ...] = (
    TaskStatus.IN_PROGRESS,
    TaskStatus.IN_REVIEW,
    TaskStatus.WALKTHROUGH,
    TaskStatus.QA,
    TaskStatus.DESIGN_REVIEW,
    TaskStatus.BLOCKED,
    TaskStatus.BUILD,
    TaskStatus.TEST,
    TaskStatus.DEPLOY,
)

# The code being written, on a sprint or on Flow.
BUILDING_STATUSES: tuple[str, ...] = (TaskStatus.IN_PROGRESS, TaskStatus.BUILD)

# The pull request being reviewed, on a sprint or on Flow.
REVIEWING_STATUSES: tuple[str, ...] = (TaskStatus.IN_REVIEW, TaskStatus.TEST)

# What no longer holds back the next task on a blueprint project. A
# draft is not on the board yet, so nobody waits on it.
ORDER_SETTLED_STATUSES: tuple[str, ...] = (*CLOSED_STATUSES, TaskStatus.DRAFT)


class TaskPriority(models.TextChoices):
    LOW = 'low', 'Low'
    MEDIUM = 'medium', 'Medium'
    HIGH = 'high', 'High'


class TaskDomain(models.TextChoices):
    """The PM lens a ticket is written in.

    Decided once by whoever writes the ticket — the codebase planner,
    `draft_sprint_tasks`, `add_task` — stored on the row, and read
    authoritatively by every downstream consumer: the FE (chip on the
    card) and filtering ("show me all backend tasks"). Never
    re-derived from title keywords after the fact.

    `GENERIC` is the fall-back lens for tasks that don't fit a
    specialty — the planner should pick it deliberately, not as
    a "didn't decide" default.

    It held six values while a project could name nine disciplines,
    so every ticket on a mobile, ML, database or AI-engineering
    project landed on `GENERIC` — the one value this docstring says is
    never a default. The five that were missing are spelled exactly as
    `Specialization` spells them, so the two compare without a
    translation table."""

    #: The eight that are also project disciplines somebody can be
    #: staffed as, spelled the way `Specialization` spells them.
    FRONTEND = 'frontend', 'Frontend'
    BACKEND = 'backend', 'Backend'
    FULLSTACK = 'fullstack', 'Full-stack'
    DATABASE = 'database', 'Database'
    ML = 'ml', 'ML'
    MOBILE = 'mobile', 'Mobile'
    AI_ENGINEERING = 'ai_engineering', 'AI Engineering'
    QA = 'qa', 'Quality Assurance'

    #: Lenses a ticket can be written in that nobody is staffed as.
    #: `DEVOPS` is how an `infrastructure` project's work reads;
    #: `DESIGN` is owned by whoever builds the components; `SECURITY`
    #: is fixing what a security scan found, as the security center
    #: writes its fix tickets.
    DESIGN = 'design', 'Design'
    DEVOPS = 'devops', 'DevOps'
    SECURITY = 'security', 'Security'
    GENERIC = 'generic', 'Generic'


class Task(BaseModel, ActorOwnedModel, SearchableModel):
    ACTOR_PREFIX = 'assignee'
    ACTOR_USER_RELATED_NAME = 'assigned_tasks'
    SEARCH_TEXT_FIELDS = ['title', 'description']

    sprint = models.ForeignKey(
        Sprint,
        on_delete=models.CASCADE,
        related_name='tasks',
    )
    # Stable, human-readable identifier — generated by `task_service`
    # on create as `{sprint.code}-{NNN:03d}` (e.g. `TXN-001`). Never
    # reused on delete; the sprint's `next_task_number` counter only
    # grows. Unique within a sprint.
    code = models.CharField(max_length=24, blank=True, default='')

    title = models.CharField(max_length=200)
    description = models.TextField(blank=True, default='')

    status = models.CharField(
        max_length=16,
        choices=TaskStatus.choices,
        default=TaskStatus.TODO,
    )
    # Populated when async enrichment fails so the FE can surface a
    # "retry enrichment" affordance. Cleared once enrichment succeeds.
    enrichment_error = models.TextField(blank=True, default='')
    priority = models.CharField(
        max_length=8,
        choices=TaskPriority.choices,
        default=TaskPriority.MEDIUM,
    )

    # The PM lens this ticket is written in. Set authoritatively by
    # the planner at draft creation (via `draft_sprint_tasks`) or by
    # the agent calling `add_task`. The enricher reads this to
    # pick the right `TaskEnricher` subclass — no more title-keyword
    # heuristics. See `TaskDomain` for the enum semantics.
    domain = models.CharField(
        max_length=16,
        choices=TaskDomain.choices,
        default=TaskDomain.GENERIC,
    )
    # Whether the ticket goes through design review, when its project has
    # it on. Null follows its area (`DesignReviewService.UI_DOMAINS`);
    # set, it is somebody's decision for this ticket.
    needs_design_review = models.BooleanField(null=True, blank=True, default=None)
    # The latest design review's verdict, kept here so a board of cards
    # reads it without a query each. Blank until somebody reviews it.
    design_review_result = models.CharField(max_length=20, blank=True, default='')
    # Optional cross-cutting domains for tickets that genuinely span
    # multiple surfaces ("add observability" → backend + devops + qa).
    # The primary `domain` still picks the enricher voice; this list
    # surfaces on the card and informs the brief that the work
    # touches other domains. Validated against `TaskDomain.values` at
    # write time; default empty list means single-domain.
    secondary_domains = models.JSONField(default=list, blank=True)

    # Sparse ordering for cheap drag-and-drop reorders.
    order = models.PositiveIntegerField(default=0)

    due_date = models.DateField(null=True, blank=True)

    completed_at = models.DateTimeField(null=True, blank=True)

    # Flow. The intent says what is wanted, why and under which limits;
    # the description is the spec. Only a person approves either.
    intent = models.TextField(blank=True, default='')
    intent_approved_at = models.DateTimeField(null=True, blank=True)
    intent_approved_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='+',
    )
    spec_approved_at = models.DateTimeField(null=True, blank=True)
    spec_approved_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='+',
    )
    # A blocked Flow ticket keeps its stage and its place in the count;
    # `blocked` the status would lose where it was.
    blocked_at = models.DateTimeField(null=True, blank=True)
    blocked_reason = models.TextField(blank=True, default='')
    # The agent that handed the ticket back to its owner, on Flow, when it could not see its stage through; empty for
    # a ticket a person blocked. Cleared as it is unblocked.
    blocked_by_agent_slug = models.CharField(max_length=64, blank=True, default='')
    # Urgent: enters any stage over its limit and sorts first. One per board.
    expedite = models.BooleanField(default=False)
    goal = models.ForeignKey('sprints.Goal', on_delete=models.SET_NULL, null=True, blank=True, related_name='tasks')
    # A Maintain ticket's signal, and its target (a finding, a service):
    # one open ticket per signal and target.
    raised_from = models.CharField(max_length=24, choices=RaisedFrom.choices, blank=True, default='')
    raised_key = models.CharField(max_length=200, blank=True, default='')

    # On a blueprint project a developer's tasks open one at a time.
    # Staff can open one early for someone who is stuck; this is that.
    unlocked_early_at = models.DateTimeField(null=True, blank=True)
    unlocked_early_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='+',
    )

    # GitHub linkage — populated as work moves to the in-progress / in-
    # review phase. All optional; multi-PR cases can be modelled
    # separately later if it matters.
    github_branch = models.CharField(max_length=200, blank=True, default='')
    github_pr_number = models.PositiveIntegerField(null=True, blank=True)
    github_pr_url = models.URLField(blank=True, default='')

    # Free-form note the user leaves when moving a task to `done`
    # WITHOUT a linked PR — a written explanation of what they did
    # (docs edit, config change, discovery, chased down a bug in
    # someone else's repo, etc.). The `done` gate requires this on
    # no-PR completions so nothing lands in `done` without either a
    # reviewer stamp or a written account of how it was completed.
    completion_note = models.TextField(blank=True, default='')

    # Who wrote the ticket. A pair rather than a user alone, because
    # most tickets here are written by an agent acting for somebody:
    # the planner drafts a sprint's worth, and recording only the
    # person it acted for had every one of them signed with the
    # apprentice's name.
    #
    # Declared by hand rather than through `ActorOwnedModel`: that
    # metaclass injects one pair per model and this one spends it on
    # `assignee`. `created_by` below is the same shape its property
    # would have been.
    created_by_user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        related_name='created_tasks',
        null=True,
        blank=True,
    )
    created_by_agent_slug = models.CharField(
        max_length=64,
        choices=AgentSlug.choices,
        blank=True,
        default='',
    )

    @property
    def created_by(self) -> TeamMate:
        """Whoever wrote it — the agent when one did, which is most
        of the time."""
        return TeamMate.from_actor_fields(self, 'created_by')

    class Meta:
        ordering = ['sprint', 'order', 'created_at']
        indexes = [
            models.Index(fields=['sprint', 'status']),
            models.Index(fields=['sprint', 'order']),
            models.Index(fields=['assignee_user', 'status']),
            models.Index(fields=['code']),
        ]
        constraints = [
            # Task codes are unique within a sprint when set (blank
            # allowed transiently for backfill / data migration paths).
            models.UniqueConstraint(
                fields=['sprint', 'code'],
                condition=~models.Q(code=''),
                name='unique_task_code_per_sprint',
            ),
            models.UniqueConstraint(
                fields=['sprint'],
                condition=models.Q(expedite=True) & ~models.Q(status__in=CLOSED_STATUSES),
                name='one_open_expedited_task_per_board',
            ),
            models.UniqueConstraint(
                fields=['sprint', 'raised_from', 'raised_key'],
                condition=~models.Q(raised_key='') & ~models.Q(status__in=CLOSED_STATUSES),
                name='one_open_task_per_raised_signal',
            ),
        ]

    def __str__(self) -> str:
        return f'{self.title} [{self.status}]'

    @classmethod
    def of_project(cls, project, task_id) -> 'Task | None':
        """One of `project`'s tasks by id, with its sprint; None for anything else."""
        if not task_id:
            return None
        return cls.objects.filter(sprint__project=project, pk=task_id).select_related('sprint').first()

    @property
    def label(self) -> str:
        """How a person names it: its code, then its title."""
        return f'{self.code} {self.title}' if self.code else self.title

    @property
    def assignee(self) -> TeamMate:
        """Whose ticket this is, naming the person when there is one.

        Declared here rather than left to `ActorOwnedModel`, which
        would hand back a plain `TeamMate` over both columns — and
        `TeamMate.kind` answers "agent" whenever a slug is present,
        because on every other actor pair a slug beside a user means
        the agent acted and the user is who it acted for. That reading
        is right for `created_by` and wrong here: a ticket Tunde is
        working for Tobi is still Tobi's ticket, and letting the agent
        win would silently repoint the board card, the digests and the
        pulse rows of every ticket that gains a teammate.

        So the two questions are asked separately: this one names who
        is accountable — the task page calls it the owner — and
        `teammate` names who is doing the work.
        """
        if self.assignee_user_id:
            return TeamMate(user=self.assignee_user)
        return TeamMate(agent_slug=self.assignee_agent_slug or '')

    @property
    def teammate(self) -> TeamMate:
        """The agent doing the work, or an empty `TeamMate`.

        Unset on an ordinary apprenticeship ticket, where the person
        in `assignee` writes the code themselves.
        """
        return TeamMate(agent_slug=self.assignee_agent_slug or '')

    @property
    def is_locked(self) -> bool:
        """On a blueprint project a task at To do opens once its sprint is
        open, its assignee's earlier tasks in the sprint are done, and every
        task it depends on is done. Work already started stays open, and
        staff can open one early."""
        if self.status != TaskStatus.TODO or self.unlocked_early_at is not None:
            return False
        if not self.sprint.project.is_blueprint_project:
            return False
        return self.sprint.is_locked or self._waits_on_earlier_own_task() or self._waits_on_dependency()

    @property
    def is_preview(self) -> bool:
        """Locked only because its sprint waits on its kickoff: open to read
        in full, not to work on."""
        return self.status == TaskStatus.TODO and self.sprint.project.is_blueprint_project and self.sprint.is_preview

    def _waits_on_earlier_own_task(self) -> bool:
        if self.assignee_user_id is None:
            return False
        before = models.Q(order__lt=self.order) | models.Q(order=self.order, created_at__lt=self.created_at)
        return (
            Task.objects.filter(before, sprint_id=self.sprint_id, assignee_user_id=self.assignee_user_id)
            .exclude(status__in=ORDER_SETTLED_STATUSES)
            .exists()
        )

    def _waits_on_dependency(self) -> bool:
        return self.dependencies.exclude(depends_on__status__in=ORDER_SETTLED_STATUSES).exists()

    @property
    def is_assigned(self) -> bool:
        return self.assignee.is_set

    def latest_review_round(self):
        """Most recent `ReviewRound` on any PR this task owns, or
        `None`. Ownership is `TaskLinkage`'s rule — the branch-code FK
        or the explicit `github_pr_number` — and the batch loader is
        the same code, so a task rendered alone and the same task
        rendered in a board cannot disagree."""
        from apps.github.services.task_pr_lookup import TaskPrLookup

        return TaskPrLookup.latest_rounds_by_task([self]).get(self.pk)

    def linked_pull_request(self):
        """Local `PullRequest` row for this task, or `None` — the most
        recently opened match, so a reopened PR wins over a stale
        earlier one. Reads the webhook-fed `status` column; no live
        GitHub call."""
        from apps.github.services.task_pr_lookup import TaskPrLookup

        return TaskPrLookup.pull_requests_by_task([self]).get(self.pk)
