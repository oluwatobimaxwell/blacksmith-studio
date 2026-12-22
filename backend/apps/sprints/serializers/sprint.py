"""Sprint serializers — reads, writes, transition envelopes."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.sprints.models import (
    Sprint,
    SprintMember,
    SprintMemberRole,
)
from apps.sprints.services.sprint_health import KickoffReading, SprintHealthService
from apps.sprints.utils.enums import KickoffState, SprintHealth
from apps.users.serializers import ActorSerializer, UserBriefSerializer
from utils.models import TeamMate


class SprintMemberSerializer(serializers.ModelSerializer):
    """Read shape for `Sprint.members`. Writes go through the
    dedicated membership endpoints, not the sprint read serializer."""

    user_brief = UserBriefSerializer(source='user', read_only=True, allow_null=True)
    # Unified actor for the member. Lets the FE render a single Actor
    # widget across user + agent members.
    actor = serializers.SerializerMethodField()

    class Meta:
        model = SprintMember
        fields = ['id', 'user', 'user_brief', 'agent_slug', 'actor', 'role', 'created_at']
        read_only_fields = fields

    @extend_schema_field(ActorSerializer(allow_null=True))
    def get_actor(self, obj: SprintMember) -> dict | None:
        mate = TeamMate(user=obj.user, agent_slug=obj.agent_slug)
        return ActorSerializer().to_representation(mate)


class SprintTaskCountsSerializer(serializers.Serializer):
    """Aggregated counts attached to the sprint read shape — populated
    by the viewset via `.annotate(...)` so list pages stay flat."""

    total = serializers.IntegerField()
    draft = serializers.IntegerField()
    todo = serializers.IntegerField()
    in_progress = serializers.IntegerField()
    in_review = serializers.IntegerField()
    walkthrough = serializers.IntegerField()
    qa = serializers.IntegerField()
    design_review = serializers.IntegerField()
    blocked = serializers.IntegerField()
    completed = serializers.IntegerField()
    cancelled = serializers.IntegerField()
    backlog = serializers.IntegerField()
    plan = serializers.IntegerField()
    design = serializers.IntegerField()
    build = serializers.IntegerField()
    test = serializers.IntegerField()
    deploy = serializers.IntegerField()
    maintain = serializers.IntegerField()


class SprintSerializer(serializers.ModelSerializer):
    members = SprintMemberSerializer(many=True, read_only=True)
    task_counts = serializers.SerializerMethodField()
    is_overdue = serializers.BooleanField(read_only=True)
    awaiting_acceptance = serializers.BooleanField(read_only=True)
    is_locked = serializers.BooleanField(read_only=True)
    is_preview = serializers.BooleanField(read_only=True)
    health = serializers.SerializerMethodField()
    kickoff_state = serializers.SerializerMethodField()
    kickoff_at = serializers.DateTimeField(
        source='kickoff_call.scheduled_at', read_only=True, allow_null=True, default=None
    )

    class Meta:
        model = Sprint
        fields = [
            'id',
            'project',
            'number',
            'code',
            'name',
            'goal',
            'level',
            'status',
            'is_backlog',
            'start_date',
            'end_date',
            'started_at',
            'completed_at',
            'archived_at',
            'created_by_user',
            'is_overdue',
            'accepted_at',
            'accepted_by',
            'awaiting_acceptance',
            'planning_brief',
            'brief',
            'brief_set_by_agent',
            'brief_set_at',
            'em_note',
            'em_note_set_by_agent',
            'em_note_set_at',
            'focus_competency_slug',
            'focus_set_by_agent',
            'focus_set_at',
            'created_at',
            'updated_at',
            'members',
            'task_counts',
            'health',
            'kickoff_state',
            'kickoff_at',
            'is_locked',
            'is_preview',
            # The two ceremonies' calls, so a page can open the one just booked.
            'kickoff_call',
            'retro_call',
        ]
        read_only_fields = fields

    @extend_schema_field(SprintTaskCountsSerializer)
    def get_task_counts(self, obj: Sprint) -> dict[str, int]:
        return obj.task_stats()

    @extend_schema_field(serializers.ChoiceField(choices=SprintHealth.choices, allow_null=True))
    def get_health(self, obj: Sprint) -> str | None:
        return SprintHealthService().compute(obj)

    @extend_schema_field(serializers.ChoiceField(choices=KickoffState.choices))
    def get_kickoff_state(self, obj: Sprint) -> str:
        return KickoffReading.of(obj)


class SprintMemberInputSerializer(serializers.Serializer):
    """Body for `POST /sprints/<id>/members/` — XOR user_id / agent_slug.
    `role` defaults to `contributor`."""

    user_id = serializers.UUIDField(required=False, allow_null=True)
    agent_slug = serializers.CharField(required=False, allow_blank=True, default='')
    role = serializers.ChoiceField(
        choices=SprintMemberRole.choices,
        default=SprintMemberRole.CONTRIBUTOR,
        required=False,
    )

    def validate(self, attrs: dict) -> dict:
        user_id = attrs.get('user_id')
        agent_slug = (attrs.get('agent_slug') or '').strip()
        if bool(user_id) == bool(agent_slug):
            raise serializers.ValidationError(
                'Provide exactly one of user_id or agent_slug.',
            )
        attrs['agent_slug'] = agent_slug
        return attrs


class CreateSprintInputSerializer(serializers.Serializer):
    """Body for `POST /sprints/` — `project_id` is required (sprints
    are always scoped to a project), `code` is the stable handle that
    prefixes every task in the sprint. Members are optional."""

    project_id = serializers.UUIDField()
    # Optional — when blank the service derives a code from the name
    # (e.g. "Onboarding polish" → "OP"). Supply explicitly to override.
    code = serializers.RegexField(
        regex=r'^[A-Z][A-Z0-9_]{1,11}$',
        max_length=12,
        required=False,
        allow_blank=True,
        default='',
        error_messages={
            'invalid': ('Sprint code must be 2-12 uppercase letters/digits/underscores starting with a letter.'),
        },
    )
    name = serializers.CharField(max_length=200)
    goal = serializers.CharField(required=False, allow_blank=True, default='')
    # Optional arc level (1-5). Service snapshots the project's
    # current level when omitted.
    level = serializers.IntegerField(
        required=False,
        min_value=1,
        max_value=5,
        allow_null=True,
    )
    start_date = serializers.DateField()
    end_date = serializers.DateField()
    members = SprintMemberInputSerializer(many=True, required=False, default=list)

    def validate(self, attrs: dict) -> dict:
        if attrs['start_date'] >= attrs['end_date']:
            raise serializers.ValidationError(
                {
                    'end_date': 'end_date must be after start_date.',
                }
            )
        return attrs


class UpdateSprintInputSerializer(serializers.Serializer):
    """Body for `PATCH /sprints/<id>/`. Every field optional —
    omitted fields are left untouched."""

    name = serializers.CharField(max_length=200, required=False)
    goal = serializers.CharField(required=False, allow_blank=True)
    start_date = serializers.DateField(required=False)
    end_date = serializers.DateField(required=False)

    def validate(self, attrs: dict) -> dict:
        start = attrs.get('start_date')
        end = attrs.get('end_date')
        if start and end and start >= end:
            raise serializers.ValidationError(
                {
                    'end_date': 'end_date must be after start_date.',
                }
            )
        return attrs


class SprintCountsSerializer(serializers.Serializer):
    """Per-status counts envelope for the menu badges."""

    planned = serializers.IntegerField()
    active = serializers.IntegerField()
    completed = serializers.IntegerField()
    archived = serializers.IntegerField()


class CompleteSprintResponseSerializer(serializers.Serializer):
    """Response shape for the legacy HTTP complete endpoint. Kept
    around in case the agent dispatch surface ever needs to render a
    sprint completion via OpenAPI — the live HTTP path is now read-only,
    so this serializer is not bound to any view."""

    sprint = SprintSerializer()
    open_task_ids = serializers.ListField(child=serializers.UUIDField())


# Re-export for ENUM_NAME_OVERRIDES discovery.
__all__ = [
    'CompleteSprintResponseSerializer',
    'CreateSprintInputSerializer',
    'SprintCountsSerializer',
    'SprintMemberInputSerializer',
    'SprintMemberSerializer',
    'SprintSerializer',
    'SprintTaskCountsSerializer',
    'UpdateSprintInputSerializer',
]
