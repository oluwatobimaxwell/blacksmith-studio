"""Serializer for an agent class.

Agents live as an in-memory registry (`apps.ai.agent_registry`), not a
database table. The instance the serializer receives is an agent *class*
(a `BaseAgent` subclass): `slug` is a `ClassVar` on the class, and
`persona` is a class-attribute `AgentPersona` dataclass.

Only the identity essentials ship over the API — the long bio fields on
the persona (`personality`, `location`, `family`, `background`,
`interests`) are LLM-side material and stay server-side.

`avatar_url` is derived from the slug by convention — every agent has
one file at `static/agents/<slug>.png`. The serializer composes the
relative path and `resolve_avatar_url` turns it into a public absolute
URL the FE can load via `<img>`. If a file is missing the browser
will 404 and the `Avatar` component falls back to the initial.

`latest_message` is the most recent message *from this agent* in the
requesting user's ONE_TO_ONE conversation with them, or `null` if
they haven't heard from the agent in this project. `has_unread` is
True when that DM has messages newer than their `last_read_at` (or
they've never opened it). Both require `project_id` in serializer
context — without one, both fields are `null` / `False`. That's how
a member of Project A doesn't see Adaeze's message from Project B
bleeding into the Project A dashboard (or an old project they were
removed from).
"""

from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from utils.uuid_text import UuidText

from apps.ai.models import Conversation, ConversationKind
from apps.ai.team_duties import TeamDuties, TeamDuty
from apps.ai.serializers.message import MessageSerializer


class TeamSerializer(serializers.Serializer):
    """Sub-team an agent belongs to. Mirrors the `TeamMeta` dataclass —
    `id` is the stable key the FE groups on; `label` / `short_label` /
    `description` / `order` are the display metadata so the FE doesn't
    need its own copy of any of this."""

    id = serializers.CharField()
    label = serializers.CharField()
    short_label = serializers.CharField()
    description = serializers.CharField()
    order = serializers.IntegerField()


class AgentSerializer(serializers.Serializer):
    slug = serializers.CharField()
    name = serializers.CharField(source='persona.name')
    role = serializers.CharField(source='persona.role')
    pronouns = serializers.CharField(source='persona.pronouns')
    intro = serializers.CharField(source='persona.intro')
    email = serializers.EmailField(source='persona.email')
    phone = serializers.CharField(source='persona.phone')
    avatar_url = serializers.CharField(source='persona.image_url')
    latest_message = serializers.SerializerMethodField()
    has_unread = serializers.SerializerMethodField()
    team = serializers.SerializerMethodField()
    role_key = serializers.CharField(help_text='The role this agent fills (em, tl, staff, …).')
    duties = serializers.SerializerMethodField()

    @extend_schema_field(serializers.ListField(child=serializers.ChoiceField(choices=TeamDuty.choices)))
    def get_duties(self, agent_cls) -> list[str]:
        return TeamDuties.of(agent_cls.role_key)

    @extend_schema_field(TeamSerializer)
    def get_team(self, agent_cls) -> dict:
        return TeamSerializer(agent_cls.team.value).data

    @extend_schema_field(MessageSerializer(allow_null=True))
    def get_latest_message(self, agent_cls):
        conversation = self._dm_for(agent_cls)
        if conversation is None:
            return None
        message = (
            conversation.messages
            .filter(produced_by_run__agent_slug=agent_cls.slug)
            .order_by('-created_at')
            .first()
        )
        if message is None:
            return None
        return MessageSerializer(message, context=self.context).data

    @extend_schema_field(serializers.BooleanField())
    def get_has_unread(self, agent_cls) -> bool:
        conversation = self._dm_for(agent_cls)
        if conversation is None or conversation.last_message_at is None:
            return False
        request = self.context['request']
        # Single-row lookup of the caller's `last_read_at` on this
        # DM — the conversation queryset above is already user-filtered
        # so this never returns another participant's read state.
        last_read = (
            conversation.participants
            .filter(user=request.user)
            .values_list('last_read_at', flat=True)
            .first()
        )
        return last_read is None or conversation.last_message_at > last_read

    def _dm_for(self, agent_cls) -> Conversation | None:
        """The caller's 1:1 DM with this agent on the project in
        context. Returns None when there's no `project_id` in context,
        when the id isn't a UUID, when the request is anonymous, or
        when the caller has never DM'd this agent in that project.

        Strictly project-scoped by design — the workspace-wide fallback
        this used to have let a member on Project A see the "latest
        message from your EM" pulled from a Project B DM they no longer
        belong to. Callers that don't have a project in scope should
        expect `null` here; the frontend hook already declines to
        render `latest_message` / `has_unread` in that case."""
        request = self.context.get('request')
        if request is None or not request.user.is_authenticated:
            return None
        project_id = self.context.get('project_id')
        if not isinstance(project_id, str) or not UuidText.is_valid(project_id):
            return None
        return Conversation.objects.filter(
            kind=ConversationKind.ONE_TO_ONE,
            participants__user=request.user,
            agent_runs__agent_slug=agent_cls.slug,
            project_id=project_id,
        ).order_by('-created_at').first()

