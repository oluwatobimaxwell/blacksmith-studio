"""
`Project` is the months-long apprenticeship arc. Creation is a small,
decisive act — the user picks a repo (new or existing), an archetype, and a
specialization. Once the project exists, the post-creation setup ceremony
(GitHub App install, scaffolding, EM conversation, plan generation) happens
inside the project context. Two orthogonal status fields express this:

  - `status`        — lifecycle: active / archived
  - `setup_status`  — onboarding ceremony: incomplete / complete
"""

import secrets

from django.conf import settings
from django.core.validators import (
    MaxValueValidator,
    MinValueValidator,
    RegexValidator,
)
from django.db import models

from apps.projects.models.enums.delivery_mode import DeliveryMode
from utils.models import (
    BaseModel,
    SearchableManager,
    SearchableModel,
)


def _generate_api_token() -> str:
    """Legacy — kept importable so frozen migration 0009 can still
    resolve `default=_generate_api_token`. No new code calls this;
    the `api_token` field was dropped in favour of the App
    installation-token flow. Delete once migration 0009 is
    squashed."""
    return secrets.token_urlsafe(32)


# Short stable handle for a project — surfaced in URLs, breadcrumbs,
# and as a prefix when discussing sprint codes in conversation. Same
# regex as sprint codes so both spaces feel like one family. Optional
# at the model layer so existing rows don't need a backfill; the
# project setup wizard / API enforces it for new projects.
PROJECT_CODE_REGEX = r'^[A-Z][A-Z0-9_]{1,11}$'
PROJECT_CODE_VALIDATOR = RegexValidator(
    PROJECT_CODE_REGEX,
    message='Project code must be 2-12 uppercase letters/digits/underscores starting with a letter.',
)


class ProjectStatus(models.TextChoices):
    ACTIVE = 'active', 'Active'
    ARCHIVED = 'archived', 'Archived'


class SetupStatus(models.TextChoices):
    INCOMPLETE = 'incomplete', 'Incomplete'
    COMPLETE = 'complete', 'Complete'


class SetupStep(models.TextChoices):
    """Sub-step within the post-creation setup ceremony. Only meaningful
    while `setup_status='incomplete'`.

    `connect-github` and `pick-source` are answered by the create
    wizard before the project row exists, so a project created through
    the product lands on `install-app` and walks forward from there.
    They survive for rows that predate the wizard.

    `configure-repo` / `verify` are gone for good — they committed a
    reviewer-workflow YAML into the apprentice's repo, and the reviewer
    runs backend-side now. `install-app` came back because the App
    install still has to happen somewhere, and a step the reader passes
    through once beats a banner that follows them around.
    """

    CONNECT_GITHUB = 'connect-github', 'Connect GitHub'
    PICK_SOURCE = 'pick-source', 'Pick source'
    INSTALL_APP = 'install-app', 'Install the App'
    BUILD_SANDBOX = 'build-sandbox', 'Build the Code Sandbox'
    EM_CONVERSATION = 'em-conversation', 'EM conversation'
    PLAN_PREVIEW = 'plan-preview', 'Plan preview'

    @classmethod
    def after(cls, step: 'SetupStep') -> frozenset['SetupStep']:
        """Every step past `step`, read off the declaration order.

        Callers used to hand-list these subsets, so adding a step
        meant editing the enum and then remembering which frozensets
        elsewhere had to grow with it."""
        members = list(cls)
        return frozenset(members[members.index(step) + 1 :])

    @classmethod
    def repo_settled_step(cls) -> 'SetupStep':
        """Where a project lands once its repository is known.

        Both ways of settling a repo — picking one in the create
        wizard, forking a template — go through here, so the two
        cannot answer it differently."""
        return cls.INSTALL_APP


class SetupPath(models.TextChoices):
    NEW = 'new', 'New repository'
    EXISTING = 'existing', 'Existing repository'


class ProjectMode(models.TextChoices):
    """What the project is *for* — learning, or the job.

    The one bit that says whether a project is somebody's training
    ground or somebody's work. Today it decides one thing — whether a
    ticket has to be talked through before it closes — and it is the
    column the next teaching feature should hang off rather than
    growing a switch of its own.

    Modelled as a mode rather than a pile of independent booleans
    because the answers are not independent: nobody wants the
    walkthrough without the teaching, and a project that is half in
    each state is a bug report waiting to happen. One column, and the
    features derive from it — see `is_apprenticeship` below.
    """

    APPRENTICESHIP = 'apprenticeship', 'Apprenticeship'
    PROFESSIONAL = 'professional', 'Professional'


class QaPerformer(models.TextChoices):
    """Who runs a ticket's test cases when QA is on. The AI half is
    planned, not built: see `docs/qa-workflow.md`."""

    OWNER = 'owner', 'Task owner'
    AI = 'ai', 'AI teammates'


class Archetype(models.TextChoices):
    STARTUP_SENIOR = 'startup-senior', 'Startup Senior'
    BIG_TECH_SENIOR = 'big-tech-senior', 'Big-Tech Senior'
    CRAFT_SENIOR = 'craft-senior', 'Craft Senior'


#: The archetype taken when nobody chose one: a member who joined with a
#: focus only, or a work trial created without a role.
DEFAULT_ARCHETYPE = Archetype.STARTUP_SENIOR

#: Every team project's archetype, never asked: the strictest bar, a senior who designs for scale and writes their
#: thinking down before building.
TEAM_ARCHETYPE = Archetype.BIG_TECH_SENIOR


class Specialization(models.TextChoices):
    """Every curriculum key — but not every one of them is a job.

    Two kinds live here, and the difference is which question the value
    answers:

      - **Project disciplines** answer "what do you do on this
        project". They are assignable: a project names one, a
        membership carries one, and it drives the apprentice's training
        identity in every agent prompt.
      - **Open tracks** answer "what could anyone learn". Nobody is
        staffed as the system-design engineer; it is what a senior
        engineer in some *other* discipline does. Same for a design
        system, which is owned by whoever builds the components.

    One enum rather than two because a curriculum is keyed by this
    value and the two kinds are indistinguishable to everything
    downstream of that — the seeder, the resolver, the coverage
    records. Splitting the enum would mean two nullable columns on
    `Curriculum` and a check constraint saying exactly one is set.

    Open tracks are kept out of the project focus pickers in the UI.
    That is deliberately *not* enforced on the model yet: narrowing
    `Project.specialization` would be the real fix and is a separate
    piece of work. Until then, `OPEN_TRACKS` is the one place that says
    which is which, so the eventual enforcement has something to read.
    """

    # ── project disciplines: assignable ──────────────────────────────
    FRONTEND = 'frontend', 'Frontend'
    BACKEND = 'backend', 'Backend'
    FULLSTACK = 'fullstack', 'Full-stack'
    DATABASE = 'database', 'Database'
    ML = 'ml', 'ML'
    INFRASTRUCTURE = 'infrastructure', 'Infrastructure'
    MOBILE = 'mobile', 'Mobile'
    AI_ENGINEERING = 'ai_engineering', 'AI Engineering'
    QA = 'qa', 'Quality Assurance'

    # ── open tracks: learnable by anyone, never a project role ───────
    SYSTEM_DESIGN = 'system_design', 'System Design'
    DESIGN_SYSTEM = 'design_system', 'Design System'
    ENGINEERING_PRACTICE = 'engineering_practice', 'Working as an Engineer'
    ENGINEERING_LAWS = 'engineering_laws', 'Laws of Software Engineering'


# Declared as a frozenset of the open ones rather than of the
# assignable ones on purpose: a new discipline is the common case and
# should need no edit here, while promoting something to an open track
# is the rare, deliberate act that should.
OPEN_TRACKS: frozenset[str] = frozenset(
    {
        Specialization.SYSTEM_DESIGN,
        Specialization.DESIGN_SYSTEM,
        Specialization.ENGINEERING_PRACTICE,
        Specialization.ENGINEERING_LAWS,
    }
)


def project_specializations() -> tuple[str, ...]:
    """The disciplines a project or membership may name."""
    return tuple(value for value in Specialization.values if value not in OPEN_TRACKS)


def project_choices() -> list[tuple[str, str]]:
    """`(value, label)` pairs a project focus picker may offer.

    Not wired to the model fields yet — see the enum docstring. Read by
    anything that presents a focus for selection so the open tracks are
    excluded in one place rather than per surface."""
    return [(value, label) for value, label in Specialization.choices if value not in OPEN_TRACKS]


class ProjectQuerySet(models.QuerySet):
    def live(self):
        """Projects that are actually running — active and past setup.
        The predicate every scheduled job means by "a real workspace";
        keeping it here stops the four callers drifting apart."""
        return self.filter(
            status=ProjectStatus.ACTIVE,
            setup_status=SetupStatus.COMPLETE,
        )

    def live_for(self, organization):
        return self.live().filter(organization=organization)


class Project(BaseModel, SearchableModel):
    SEARCH_TEXT_FIELDS = ['name', 'description']

    # `from_queryset` rather than `as_manager`: SearchableModel's
    # manager defers the embedding columns, and a plain queryset
    # manager would drop that and `semantic_search` with it.
    objects = SearchableManager.from_queryset(ProjectQuerySet)()

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='projects',
    )

    # The workspace the project lives in. Defaults to the owner's
    # personal org via the project-create service; the apprentice can
    # also pick a team org they're enrolled in. PROTECT so deleting an
    # org doesn't silently nuke project rows — orgs hold long-lived
    # standup / billing context.
    organization = models.ForeignKey(
        'organizations.Organization',
        on_delete=models.PROTECT,
        related_name='projects',
    )

    # Required at creation
    name = models.CharField(max_length=100)
    # Short stable handle ("BLACK", "TXN_V2"). Optional at the column
    # layer so we can roll this out without a data backfill; the API
    # validates the regex when set, and the unique constraint kicks in
    # whenever a project has a non-empty code.
    code = models.CharField(
        max_length=12,
        blank=True,
        default='',
        validators=[PROJECT_CODE_VALIDATOR],
    )
    archetype = models.CharField(max_length=32, choices=Archetype.choices)
    specialization = models.CharField(max_length=32, choices=Specialization.choices)
    setup_path = models.CharField(max_length=16, choices=SetupPath.choices)

    # Set by the team during kickoff; the elevator-pitch for the project.
    description = models.TextField(blank=True, default='')

    # Lifecycle
    status = models.CharField(
        max_length=16,
        choices=ProjectStatus.choices,
        default=ProjectStatus.ACTIVE,
    )

    # Post-creation setup ceremony
    setup_status = models.CharField(
        max_length=16,
        choices=SetupStatus.choices,
        default=SetupStatus.INCOMPLETE,
    )
    setup_step = models.CharField(
        max_length=32,
        choices=SetupStep.choices,
        default=SetupStep.CONNECT_GITHUB,
    )
    # Vestigial: nothing has written this since the setup ceremony was
    # retired, and it is read-only on the wire. `setup_status` is the
    # live signal. Kept only until a migration can drop it.
    setup_verified_at = models.DateTimeField(null=True, blank=True)

    # Repository — `selected_repo_id` is set on Path B; `repo_full_name` and
    # `github_installation_id` are populated during the post-creation setup.
    selected_repo_id = models.CharField(max_length=64, blank=True, default='')
    repo_full_name = models.CharField(max_length=200, blank=True, default='')
    github_installation_id = models.BigIntegerField(null=True, blank=True)
    # Whether anyone can open the repository on GitHub. `None` until
    # `RepoVisibilityService` has asked, and treated as private then.
    repo_is_public = models.BooleanField(null=True, blank=True)
    repo_visibility_checked_at = models.DateTimeField(null=True, blank=True)

    # The starter template the project was forked from (Path A only).
    # Stored as a nullable FK so the Settings view can show "Forked from X"
    # with the template's name, stack, and source repo without an extra
    # round-trip. `SET_NULL` so retiring a template doesn't cascade-delete
    # downstream projects. Null on Path B and on projects that pre-date
    # this field.
    template = models.ForeignKey(
        'ProjectTemplate',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='projects',
    )

    # Whether this project was started from a blueprint — a curated
    # route, on a scaffold we forked. Set at creation and never
    # changed.
    #
    # Not a duplicate of the `Build` row that carries the route. This
    # says *how the project came to exist*; the row says *where in the
    # route it is*, and a route can be abandoned while the fact that
    # the codebase started from a known scaffold at a known commit
    # stays true for as long as the repository does. Anything
    # reasoning about the code's origins reads this; anything
    # reasoning about the route reads `project.build`.
    is_from_blueprint = models.BooleanField(default=False)

    # The project's calibration reference, written once at the owner's
    # plan acceptance and never moved. Distinct from
    # `ProjectMembership.level`, which is what a *person* is at — read
    # this as someone's level and you freeze them at whatever the
    # project was calibrated to on day one.
    level = models.PositiveSmallIntegerField(
        default=1,
        validators=[MinValueValidator(1), MaxValueValidator(5)],
    )
    intro_completed_at = models.DateTimeField(null=True, blank=True)

    # Learning ground or the job. Apprenticeship by default —
    # teaching is the point of the product, not an add-on, and a mode
    # nobody switches into is a mode that does not exist.
    #
    # Read live, at the moment each gate runs — never copied onto a
    # task or a sprint. One source of truth, no snapshot to drift, and
    # no migration the day someone asks why a ticket is following a
    # rule its project no longer has. The cost is that the mode can
    # change under work in flight, which the gates answer: they run on
    # transitions only, so switching modes never reaches back into a
    # ticket that has already closed.
    mode = models.CharField(
        max_length=16,
        choices=ProjectMode.choices,
        default=ProjectMode.APPRENTICESHIP,
    )

    # The owner holds the project but does not work on it: a work
    # trial's project, owned by a manager and worked by the applicant.
    # The owner gets no membership, so they never count as one of the
    # people on it; who does the work is `ProjectWorkers`.
    is_managed = models.BooleanField(default=False)

    # Whether agents may be put on tickets here at all. Off by
    # default, and deliberately a second switch rather than something
    # professional mode implies: the mode says what a project is for,
    # and this says whether somebody has decided to let an agent write
    # into their repository. Plenty of professional teams will want
    # the first and not the second, and turning the mode on should not
    # quietly answer a question nobody was asked.
    ai_teammates_enabled = models.BooleanField(default=False)

    # QA on a teammate's ticket: the studio offers the QA engineer, who
    # writes the ticket's test cases when asked, and the ticket cannot
    # close until every one has passed. Off by default. See
    # `docs/qa-workflow.md`.
    qa_enabled = models.BooleanField(default=False)
    # Design review on a ticket: a person looks at how the change looks and
    # approves it or asks for changes, after QA. Each ticket says whether it
    # needs one. Off by default.
    design_review_enabled = models.BooleanField(default=False)
    # Where design review looks at a ticket's change: a staging site or a
    # dev server, shown in the studio. See `docs/design-review.md`.
    test_environment_url = models.URLField(max_length=500, blank=True, default='')
    qa_performed_by = models.CharField(
        max_length=16,
        choices=QaPerformer.choices,
        default=QaPerformer.OWNER,
    )

    # Stamped once the initial project-planning job has produced the
    # project's first sprint. Used as an idempotency marker so re-runs
    # of the job are no-ops.
    planning_completed_at = models.DateTimeField(null=True, blank=True)

    # Stamped the moment a planning Celery task is dispatched for
    # this project (initial or next-sprint), cleared the moment the
    # worker completes. The dashboard reads this to render an
    # "EM is planning…" state between the apprentice's "I'm ready"
    # click and the sprint actually landing. A stale timestamp
    # (older than ~10 min) is treated as "worker died" by the FE
    # so the dashboard recovers without manual intervention.
    planning_dispatched_at = models.DateTimeField(null=True, blank=True)

    # Dated sprints, or Flow's stages: see `FlowMode`, which also reads
    # the instance switch before a project's mode counts.
    delivery_mode = models.CharField(max_length=8, choices=DeliveryMode.choices, default=DeliveryMode.default)

    class Meta:
        ordering = ['-created_at']
        constraints = [
            models.UniqueConstraint(
                fields=['user', 'code'],
                condition=~models.Q(code=''),
                name='unique_project_code_per_user',
            ),
            # Scoped to the workspace, not the person. The same repo
            # is one project inside a given workspace — two people in
            # an academy should not each open their own project on it
            # and split the sprints in half. Across workspaces it is
            # fair game: someone running their own repo personally and
            # again inside a cohort is doing two different pieces of
            # work with two different teams around them.
            models.UniqueConstraint(
                fields=['organization', 'repo_full_name'],
                condition=~models.Q(repo_full_name=''),
                name='unique_project_repo_per_organization',
            ),
        ]

    @property
    def is_apprenticeship(self) -> bool:
        """The named question every teaching gate asks, so that the day
        a third mode arrives there is one place to decide which side of
        it each falls on."""
        return self.mode == ProjectMode.APPRENTICESHIP

    @property
    def allows_ai_teammates(self) -> bool:
        """Whether an agent may be put on a ticket here.

        Two conditions, asked as one question so the endpoint, the
        settings form and the task page cannot each compose them
        differently. Professional mode is what the feature belongs to;
        the switch is whether this particular team wants it. On Flow it is
        always on: its Build stage is an agent writing the ticket.
        """
        from apps.sprints.flow.services.flow_mode import FlowMode

        return self.is_professional and (self.ai_teammates_enabled or FlowMode.applies(self))

    @property
    def is_professional(self) -> bool:
        """The same question from the other side, for the gates that
        open on the job rather than closing on the teaching.

        Not `not is_apprenticeship`, deliberately. The day a third mode
        arrives, "this is the job" and "this is not the training" stop
        being the same claim, and a feature that meant the first would
        silently start applying to the new mode. Written out, each gate
        has already said which it meant.
        """
        return self.mode == ProjectMode.PROFESSIONAL

    def __str__(self) -> str:
        return f'{self.name} [{self.status} · {self.setup_status}]'

    def save(self, *args, **kwargs) -> None:
        # Auto-derive the project code when blank. Imported lazily so
        # the `utils.codes` module doesn't get pulled into apps/projects'
        # import graph at module-load time.
        if not self.code and self.name:
            from utils.codes import derive_code, unique_code

            base = derive_code(self.name, max_length=6)
            if base:

                def _exists(candidate: str) -> bool:
                    qs = Project.objects.filter(
                        user_id=self.user_id,
                        code=candidate,
                    )
                    if self.pk:
                        qs = qs.exclude(pk=self.pk)
                    return qs.exists()

                self.code = unique_code(base, exists=_exists, max_length=12)
        # Default the home workspace to the owner's personal org so
        # bare `Project.objects.create(user=...)` calls (test factories
        # and ad-hoc scripts) honour the NOT NULL invariant without
        # every call-site having to pass it.
        if self.organization_id is None and self.user_id is not None:
            from apps.organizations.services import DefaultOrganizationService

            self.organization = DefaultOrganizationService.require_for(self.user)
        if self.organization_id is not None:
            from apps.projects.services.workspace_mode import WorkspaceProjectMode

            WorkspaceProjectMode().apply(self)
        creating = self._state.adding
        super().save(*args, **kwargs)
        # The creator always holds an active membership — access
        # control reads memberships, never `user` directly. Stamped
        # onboarded because the owner walks the project-level setup
        # ceremony, not the member join flow. A managed project's owner
        # holds it without working on it, so takes no seat.
        if creating and self.user_id is not None and not self.is_managed:
            from django.utils import timezone

            from apps.projects.models.project_membership import ProjectMembership

            ProjectMembership.objects.get_or_create(
                project=self,
                user_id=self.user_id,
                removed_at=None,
                defaults={
                    'archetype': self.archetype,
                    'specialization': self.specialization,
                    'onboarding_completed_at': timezone.now(),
                },
            )

    @property
    def is_active(self) -> bool:
        return self.status == ProjectStatus.ACTIVE

    @property
    def is_blueprint_project(self) -> bool:
        return getattr(self, 'build', None) is not None

    @property
    def is_setup_complete(self) -> bool:
        return self.setup_status == SetupStatus.COMPLETE
