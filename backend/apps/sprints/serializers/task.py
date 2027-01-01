"""Task serializers — reads + write bodies + status transition body."""

from __future__ import annotations

from urllib.parse import quote

from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.ai.agent_slugs import AgentSlug
from apps.github.models import ReviewResult, ReviewRound
from apps.users.serializers import ActorSerializer, UserBriefSerializer
from utils.capabilities.serializers import (
    CapabilitySerializerMixin,
    capability_map_serializer,
)

# "the batch loader had no answer for this task" is different from
# "this task has no PR" — the second is a real result the map records
# by omission. Conflating them would send a list view back to querying
# per row for every task without a PR, which is most of them.
_MISSING = object()

from apps.sprints.models import SprintEvent, Task, TaskRun, TaskPriority, TaskStatus
from apps.sprints.serializers.branch_name import BRANCH_NAME_REGEX, validate_branch_name
from apps.sprints.serializers.run_connector import RunConnectorSerializer
from apps.sprints.serializers.task_link import TaskLinkSerializer
from apps.sprints.task_extras import TaskExtras

#: Payload key → capability behind it. Deleting a task is project
#: management authority: irreversible, and it takes the row's comments
#: and PR links with it. Cancelling stays open to every member as the
#: reversible option the board leads with.
TASK_CAPABILITIES: dict[str, str] = {
    'can_delete': 'can_manage_project',
    # The workspace's standing, not the caller's role: whether anyone
    # reviews this ticket's pull request. Without it the ticket goes
    # straight to Done.
    'can_request_review': 'plan.can_create',
}

TaskCapabilitiesSerializer = capability_map_serializer(
    'TaskCapabilities', TASK_CAPABILITIES,
)


class TaskSerializer(CapabilitySerializerMixin, serializers.ModelSerializer):
    is_assigned = serializers.BooleanField(read_only=True)
    assignee_user_brief = UserBriefSerializer(
        source='assignee_user', read_only=True, allow_null=True,
    )
    created_by_user_brief = UserBriefSerializer(
        source='created_by_user', read_only=True, allow_null=True,
    )
    # Unified read shapes — let the FE render a single Actor widget
    # without branching on `*_user` / `*_agent_slug` pairs. The legacy
    # `_user` / `_user_brief` / `_agent_slug` fields stay during the
    # FE migration.
    assignee = ActorSerializer(read_only=True, allow_null=True)
    # The agent doing the work, when one is on it. Null on every
    # apprenticeship ticket, which is what the page reads to decide
    # whether it is showing somebody their own work or somebody
    # watching a teammate do it. `assignee` stays the person either
    # way — see `Task.assignee`.
    teammate = ActorSerializer(read_only=True, allow_null=True)
    # The tasks it waits on, and the ones that wait on it. Read off
    # `dependencies` / `dependents`, which the task views prefetch so a
    # board of cards costs two queries, not two per card.
    waits_on = serializers.SerializerMethodField()
    needed_by = serializers.SerializerMethodField()
    created_by = serializers.SerializerMethodField()
    github_branch_url = serializers.SerializerMethodField()
    latest_review_result = serializers.SerializerMethodField()
    pull_request_status = serializers.SerializerMethodField()
    # What this viewer may do to the row. Computed server-side by the
    # same rule the endpoint enforces, so the button and the request
    # can't disagree.
    capabilities = serializers.SerializerMethodField()
    # Who the apprentice talks to about this ticket. Server-side
    # because `TicketAgents` owns the domain → role map, and its
    # whole reason for existing is that the surfaces asking "who owns
    # this work" must not each keep their own copy. The FE reads a
    # slug and looks the persona up; it never learns the mapping.
    responder_agent_slug = serializers.SerializerMethodField()
    is_locked = serializers.BooleanField(read_only=True)
    is_preview = serializers.BooleanField(read_only=True)
    # Whether the ticket goes through design review: its project has it on,
    # and the ticket needs it, as set or by its area. The surfaces draw the
    # stage from this and the verdict beside it.
    design_review_required = serializers.SerializerMethodField()
    # The asking person's latest studio chat that worked the ticket, where "Open chat" goes; null when none has, or
    # when the task was read without it (a pushed update), and then the ticket's studio address finds it.
    chat_session_id = serializers.SerializerMethodField()

    class Meta:
        model = Task
        fields = [
            'id', 'sprint', 'code', 'title', 'description', 'status',
            'priority', 'domain', 'assignee_user', 'assignee_user_brief',
            'assignee_agent_slug', 'assignee', 'teammate',
            'order', 'due_date', 'completed_at', 'is_assigned',
            'enrichment_error',
            'github_branch', 'github_branch_url',
            'github_pr_number', 'github_pr_url',
            'completion_note', 'latest_review_result',
            'pull_request_status',
            'needs_design_review', 'design_review_result', 'design_review_required',
            'created_by_user', 'created_by_user_brief', 'created_by',
            'capabilities', 'responder_agent_slug', 'is_locked', 'is_preview',
            'waits_on', 'needed_by', 'chat_session_id',
            'blocked_reason', 'blocked_at', 'expedite',
            'created_at', 'updated_at',
        ]
        read_only_fields = fields

    capability_map = TASK_CAPABILITIES

    def get_fields(self) -> dict:
        return {**super().get_fields(), **TaskExtras.fields()}

    @extend_schema_field(serializers.UUIDField(allow_null=True))
    def get_chat_session_id(self, obj: Task) -> str | None:
        found = getattr(obj, 'chat_session_id', None)
        return str(found) if found else None

    @extend_schema_field(TaskLinkSerializer(many=True))
    def get_waits_on(self, obj: Task) -> list:
        return TaskLinkSerializer([link.depends_on for link in obj.dependencies.all()], many=True).data

    @extend_schema_field(TaskLinkSerializer(many=True))
    def get_needed_by(self, obj: Task) -> list:
        return TaskLinkSerializer([link.task for link in obj.dependents.all()], many=True).data

    @extend_schema_field(TaskCapabilitiesSerializer())
    def get_capabilities(self, obj: Task) -> dict:
        return self.capabilities_for(project=obj.sprint.project)

    @extend_schema_field(serializers.CharField(allow_blank=True))
    def get_responder_agent_slug(self, obj: Task) -> str:
        """The teammate who answers about this ticket: the one writing it, or with nobody on it, whoever answers about
        its domain.

        A dict lookup against the domain map plus a registry read — no
        query — so a board serializing every task in a sprint costs
        nothing extra. Falls back to the EM inside the resolver, which
        is why an unmapped or absent domain still names somebody.
        """
        from apps.ai.services.ticket_agents import TicketAgents

        return TicketAgents().responder_for_task(obj)

    @extend_schema_field(
        # Read off the model rather than listed here. The two drifted
        # the moment `cancelled` was added: the field kept serving a
        # value the schema said could not happen, so the client's
        # lookup table had no row for it.
        serializers.ChoiceField(
            choices=ReviewResult.values, allow_null=True,
        ),
    )
    def get_latest_review_result(self, obj: Task) -> str | None:
        latest = self._prefetched('review_rounds', obj)
        if latest is _MISSING:
            latest = obj.latest_review_round()
        return latest.result if latest else None

    @extend_schema_field(serializers.BooleanField())
    def get_design_review_required(self, obj: Task) -> bool:
        from apps.sprints.services.checks.design_review_service import DesignReviewService

        return DesignReviewService.applies(obj)

    @extend_schema_field(
        serializers.ChoiceField(
            choices=['draft', 'open', 'merged', 'closed'],
            allow_null=True,
        ),
    )
    def get_pull_request_status(self, obj: Task) -> str | None:
        pr = self._prefetched('pull_requests', obj)
        if pr is _MISSING:
            pr = obj.linked_pull_request()
        return pr.status if pr else None

    @staticmethod
    def _prefetched(key: str, obj: Task):
        """The batch loader's answer for this task, or `_MISSING`.

        A list view resolves every task's PR in two queries and puts
        the maps in serializer context; anything serializing one task
        (retrieve, a transition response) has no map and falls back to
        the per-object lookup. `_MISSING` rather than `None` because
        "no PR for this task" is a real answer the map records by
        omission, and treating it as absent would send the list view
        back to querying per row.
        """
        source = TaskSerializer._context_maps(obj).get(key)
        if source is None:
            return _MISSING
        return source.get(obj.pk)

    @staticmethod
    def _context_maps(obj: Task) -> dict:
        return getattr(obj, '_pr_maps', None) or {}

    @extend_schema_field(ActorSerializer(allow_null=True))
    def get_created_by(self, obj: Task) -> dict | None:
        # The row's own pair. Wrapping the user alone named the person
        # an agent was acting for, so a sprint the planner drafted was
        # signed by the apprentice who read it.
        if not obj.created_by:
            return None
        return ActorSerializer().to_representation(obj.created_by)

    @extend_schema_field(serializers.CharField(allow_null=True))
    def get_github_branch_url(self, obj: Task) -> str | None:
        branch = obj.github_branch
        if not branch:
            return None
        sprint = obj.sprint
        repo = sprint.project.repo_full_name if sprint and sprint.project else ''
        if not repo:
            return None
        return f'https://github.com/{repo}/tree/{quote(branch, safe="/")}'


class TaskLiveSerializer(TaskSerializer):
    """The ticket as sent to every tab on the project when its work changes
    it: the same shape, less what is one viewer's own: what they may do, and their chat on it."""

    capabilities = None
    chat_session_id = None

    class Meta(TaskSerializer.Meta):
        fields = [field for field in TaskSerializer.Meta.fields if field not in ('capabilities', 'chat_session_id')]
        read_only_fields = fields


class CreateTaskInputSerializer(serializers.Serializer):
    title = serializers.CharField(max_length=200)
    description = serializers.CharField(required=False, allow_blank=True, default='')
    priority = serializers.ChoiceField(
        choices=TaskPriority.choices, default=TaskPriority.MEDIUM, required=False,
    )
    assignee_user_id = serializers.UUIDField(required=False, allow_null=True)
    assignee_agent_slug = serializers.CharField(
        required=False, allow_blank=True, default='',
    )
    due_date = serializers.DateField(required=False, allow_null=True)

    def validate(self, attrs: dict) -> dict:
        user_id = attrs.get('assignee_user_id')
        slug = (attrs.get('assignee_agent_slug') or '').strip()
        if user_id and slug:
            raise serializers.ValidationError(
                'Provide at most one of assignee_user_id or assignee_agent_slug.',
            )
        attrs['assignee_agent_slug'] = slug
        return attrs


class UpdateTaskInputSerializer(serializers.Serializer):
    title = serializers.CharField(max_length=200, required=False)
    description = serializers.CharField(required=False, allow_blank=True)
    priority = serializers.ChoiceField(choices=TaskPriority.choices, required=False)
    due_date = serializers.DateField(required=False, allow_null=True)
    # Explicit "clear it" flag — sending `due_date: null` is ambiguous
    # with "don't touch it" when the field is optional.
    clear_due_date = serializers.BooleanField(required=False, default=False)
    # Sparse-int position on the board (used by drag-and-drop). The
    # service treats this as the new absolute order; clients compute
    # midpoints between siblings so neighbours don't have to shift.
    order = serializers.IntegerField(required=False, min_value=0)

    # GitHub linkage — all optional. Send `clear_github=true` to drop
    # branch + PR number + PR url together (cleaner than nulling each
    # individually).
    github_branch = serializers.CharField(
        required=False, allow_blank=True, max_length=200,
    )
    github_pr_number = serializers.IntegerField(required=False, allow_null=True)
    github_pr_url = serializers.URLField(
        required=False, allow_blank=True,
    )
    clear_github = serializers.BooleanField(required=False, default=False)


class AssignTaskInputSerializer(serializers.Serializer):
    """Body for `POST /tasks/<id>/assign/`. Human-only: the FE hands
    work to a project member (or unassigns). Agent-to-agent handoffs
    stay on the AI tool surface — bringing them into the human UI
    would just clutter the picker with names apprentices can't
    actually mention off-frame.

    Send `user_id` = an active project member's pk, or omit / null
    it to unassign.
    """
    user_id = serializers.IntegerField(required=False, allow_null=True)


class ReviewFindingSerializer(serializers.Serializer):
    """One thing the reviewer found, as it was written.

    Stored as JSON on the round, so this is the shape rather than a
    model: `services.developer.review.findings.Finding` is what wrote
    it. `things_to_learn` is the reason the thing is wrong, explained
    to a peer — deliberately not the fix, because working the fix out
    from the reason is the part that teaches.
    """

    file = serializers.CharField(allow_blank=True, default='')
    line = serializers.IntegerField(default=0)
    severity = serializers.CharField(allow_blank=True, default='')
    summary = serializers.CharField(allow_blank=True, default='')
    failure_scenario = serializers.CharField(allow_blank=True, default='')
    things_to_learn = serializers.CharField(allow_blank=True, default='')


class TaskReviewRoundSerializer(serializers.ModelSerializer):
    """One review pass on this task's pull request.

    The rounds have been recorded since reviews existed — the summary,
    every finding, the verdict and the commit each was read at — and
    none of it had a way to reach the reader. The task carried one
    field, `latest_review_result`, so a reader could see *that* changes
    were requested and never *which*, and the only place the reviewer's
    actual words appeared was an email.
    """

    findings = ReviewFindingSerializer(many=True, read_only=True)

    class Meta:
        model = ReviewRound
        fields = [
            'id',
            'commit_sha',
            'result',
            'summary_text',
            'findings',
            'findings_total',
            'findings_by_severity',
            'posted_at',
        ]
        read_only_fields = fields


class TaskRunSerializer(serializers.ModelSerializer):
    """A turn of the ticket's chat, or the run that opened its pull request.

    `steps` is the trail of what the session did, so a studio opened
    minutes in shows what has happened rather than only what happens
    next. `summary` is the teammate's reply once the turn has ended.
    """

    steps = serializers.SerializerMethodField()
    connectors = RunConnectorSerializer(many=True, read_only=True)
    #: The Flow stage part the turn plays, such as `tester`; '' for the chat's own agent.
    stage_part = serializers.SerializerMethodField()

    class Meta:
        model = TaskRun
        fields = [
            'id', 'chat', 'kind', 'state', 'phase', 'agent_slug', 'conversation',
            'branch', 'commit_sha', 'pr_number', 'message', 'summary', 'blocked_action',
            'started_at', 'ended_at', 'end_asked_at', 'stop_reason', 'created_at', 'steps', 'connectors',
            'continues', 'stage_part',
        ]
        read_only_fields = fields

    def get_stage_part(self, run: TaskRun) -> str:
        from apps.sprints.services.runs.stage_turn import StageTurn

        return StageTurn.part_of(run)

    def get_steps(self, run: TaskRun) -> list:
        """What this run has done so far, oldest first. Empty on a run that
        never started and on a Redis that cannot be reached."""
        from apps.sprints.services.task_work import RunTrailArchive

        return RunTrailArchive().steps(run)


class RunStepOutputSerializer(serializers.Serializer):
    """What one command of a run wrote."""

    output = serializers.CharField()


class AssignTeammateInputSerializer(serializers.Serializer):
    """Body for `POST /tasks/<id>/teammate/`. The agent that does the
    work, which is a different question from who owns the ticket and
    so has its own endpoint.

    Three bodies, because there are three things to say. `agent_slug`
    naming one puts that agent on it. `agent_slug: ""` takes the
    teammate off. An empty body asks the service to pick, which it
    does from the ticket's domain — no default here, so an omitted
    field stays out of `validated_data` and the view can tell the two
    blanks apart.

    Only a professional project accepts a teammate; the service
    refuses the rest with a sentence the UI shows as-is.
    """
    agent_slug = serializers.ChoiceField(
        choices=AgentSlug.choices,
        required=False,
        allow_blank=True,
    )


class TransitionTaskInputSerializer(serializers.Serializer):
    """Body for `POST /tasks/<id>/transition/`. `status` is the target.

    `completion_note` is the user's written explanation of what they
    did to complete the task — required by the `done` gate when the
    task has no linked PR (a code review can't rubber-stamp it).
    Ignored on any transition other than `done`.
    """
    status = serializers.ChoiceField(choices=TaskStatus.choices)
    completion_note = serializers.CharField(
        required=False, allow_blank=True, default='',
        max_length=4000,
    )


class LinkTaskGithubInputSerializer(serializers.Serializer):
    """Body for `POST /tasks/<id>/link-github/`. The apprentice's
    narrow write surface for attaching branch + PR metadata. Pass
    `clear` to drop everything in one shot."""
    github_branch = serializers.CharField(
        required=False, allow_blank=True, default='',
    )
    github_pr_url = serializers.URLField(
        required=False, allow_blank=True, default='',
    )
    clear = serializers.BooleanField(required=False, default=False)


class CreateTaskBranchInputSerializer(serializers.Serializer):
    branch = serializers.RegexField(
        regex=BRANCH_NAME_REGEX,
        max_length=200,
        error_messages={
            'invalid': (
                'Branch name must use letters, digits, dots, '
                'slashes, dashes, or underscores.'
            ),
        },
    )
    from_branch = serializers.CharField(
        required=False, allow_blank=True, default='', max_length=200,
    )

    def validate_branch(self, value: str) -> str:
        return validate_branch_name(value)


class CreateTaskBranchResponseSerializer(serializers.Serializer):
    task = TaskSerializer()
    was_existing = serializers.BooleanField()
    source_branch = serializers.CharField(allow_blank=True)


class CreateTaskPrInputSerializer(serializers.Serializer):
    title = serializers.CharField(max_length=300)
    body = serializers.CharField(
        required=False, allow_blank=True, default='', max_length=10000,
    )
    base = serializers.CharField(
        required=False, allow_blank=True, default='', max_length=200,
    )
    draft = serializers.BooleanField(required=False, default=False)


class TaskPullRequestSerializer(serializers.Serializer):
    """Live PR state from GitHub, surfaced unchanged. Truthy `merged`
    on a `closed` PR means it shipped; otherwise it was abandoned."""

    number = serializers.IntegerField()
    url = serializers.CharField()
    title = serializers.CharField()
    state = serializers.CharField()
    merged = serializers.BooleanField()
    draft = serializers.BooleanField()
    head_ref = serializers.CharField(allow_blank=True)
    base_ref = serializers.CharField(allow_blank=True)
    merged_at = serializers.CharField(allow_null=True, required=False)
    closed_at = serializers.CharField(allow_null=True, required=False)
    updated_at = serializers.CharField(allow_null=True, required=False)


class CreateTaskPrResponseSerializer(serializers.Serializer):
    task = TaskSerializer()
    pull_request = TaskPullRequestSerializer()


class TaskPrFileSerializer(serializers.Serializer):
    """One changed file, as the walkthrough's evidence pane draws it.

    `patch` is null when GitHub declines to inline a diff — a binary
    file, or one too large. The pane says so rather than rendering an
    empty file, because "no diff available" and "no changes" look
    identical otherwise and mean very different things.
    """

    path = serializers.CharField()
    status = serializers.CharField()
    additions = serializers.IntegerField()
    deletions = serializers.IntegerField()
    patch = serializers.CharField(allow_null=True)
    #: The file's content by its blob sha, the same while it is untouched; empty for a removed file.
    sha = serializers.CharField(allow_blank=True, default='')


class TaskPushSerializer(serializers.Serializer):
    """One reply's push to the ticket's branch, as the studio's Changes page lists its turns."""

    id = serializers.UUIDField(source='push.id')
    commit_sha = serializers.CharField(source='push.commit_sha')
    before_sha = serializers.CharField(source='push.before_sha', allow_blank=True)
    pushed_at = serializers.DateTimeField(source='push.created_at')
    #: The developer's message the turn answered, cut short; empty when it was not asked for in the chat.
    asked = serializers.CharField(allow_blank=True)


class TaskActivityEventSerializer(serializers.ModelSerializer):
    """Compact event shape for the task activity feed. Hydrates the
    actor so the FE renders avatars/names without a second lookup."""

    actor_user = UserBriefSerializer(read_only=True, allow_null=True)
    # Unified actor — replaces the `actor_user` / `actor_agent_slug`
    # branching on the FE. Legacy fields stay until the FE migration
    # lands.
    actor = ActorSerializer(read_only=True, allow_null=True)
    # Which task the row is about. Redundant on the per-task feed,
    # load-bearing on the sprint-wide one: without it every line reads
    # "moved a task to Blocked" and the reader cannot tell which.
    # Null on sprint-level rows (lifecycle, membership), which have no
    # task by design.
    # `default=None` is what covers sprint-level rows, which have no
    # task. No `allow_null`: it only governs input validation, and this
    # field is read-only.
    task_code = serializers.CharField(
        source='task.code', read_only=True, default=None,
    )

    class Meta:
        model = SprintEvent
        fields = [
            'id', 'action', 'actor_user', 'actor_agent_slug', 'actor',
            'task_code', 'payload', 'created_at',
        ]
        read_only_fields = fields


__all__ = [
    'AssignTaskInputSerializer',
    'CreateTaskBranchInputSerializer',
    'CreateTaskBranchResponseSerializer',
    'CreateTaskInputSerializer',
    'CreateTaskPrInputSerializer',
    'CreateTaskPrResponseSerializer',
    'LinkTaskGithubInputSerializer',
    'TaskActivityEventSerializer',
    'TaskPrFileSerializer',
    'TaskPullRequestSerializer',
    'TaskSerializer',
    'TransitionTaskInputSerializer',
    'UpdateTaskInputSerializer',
]
