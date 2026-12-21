"""Conversation + participant serializers."""

from functools import cached_property

from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from utils.capabilities.serializers import (
    CapabilitySerializerMixin,
    capability_map_serializer,
)

from apps.ai.models import Conversation, ConversationKind, ConversationParticipant
from apps.ai.services.conversation_authority import CONVERSATION_CAPABILITIES
from apps.ai.serializers.message import MessageSerializer

ConversationCapabilitiesSerializer = capability_map_serializer(
    'ConversationCapabilities', CONVERSATION_CAPABILITIES,
)


class ParticipantSerializer(serializers.ModelSerializer):
    class Meta:
        model = ConversationParticipant
        fields = ['id', 'user', 'agent_slug', 'role_in_convo', 'created_at']
        read_only_fields = fields


class ConversationSerializer(
    CapabilitySerializerMixin, serializers.ModelSerializer,
):
    participants = ParticipantSerializer(many=True, read_only=True)
    latest_message = serializers.SerializerMethodField()
    has_unread = serializers.BooleanField(read_only=True, default=False)
    # What this viewer may do to the thread as a whole. Computed
    # server-side by the same code that enforces it, so a button and
    # its endpoint can't disagree.
    capability_map = CONVERSATION_CAPABILITIES
    capabilities = serializers.SerializerMethodField()

    class Meta:
        model = Conversation
        fields = [
            'id', 'kind', 'title', 'topic', 'project', 'status',
            'closed_at', 'created_by_user', 'last_message_at',
            'is_pinned', 'is_default', 'has_unread', 'capabilities',
            'created_at', 'updated_at', 'participants', 'latest_message',
        ]
        read_only_fields = fields

    @extend_schema_field(MessageSerializer(allow_null=True))
    def get_latest_message(self, obj: Conversation):
        msg = obj.messages.order_by('-created_at').first()
        if msg is None:
            return None
        return MessageSerializer(msg, context=self.context).data

    @extend_schema_field(ConversationCapabilitiesSerializer())
    def get_capabilities(self, obj: Conversation) -> dict:
        request = self.context.get('request')
        return self._authority.payload(
            user=getattr(request, 'user', None), conversation=obj,
        )

    @cached_property
    def _authority(self):
        """One per serializer, over the mixin's single orchestrator —
        together they are what stops a paginated list asking the same
        authorisation question once per row."""
        from apps.ai.services.conversation_authority import ConversationAuthority

        return ConversationAuthority(self.capability_orchestrator)


class RecentConversationsQuerySerializer(serializers.Serializer):
    """What `GET /ai/conversations/recent/` is asked."""
    project_id = serializers.UUIDField(help_text='The project whose conversations to list.')


class ChannelCountsSerializer(serializers.Serializer):
    """Lightweight counts envelope used by the conversations menu badge."""
    open = serializers.IntegerField()
    closed = serializers.IntegerField()


class ChannelMemberInputSerializer(serializers.Serializer):
    """Body for `POST /conversations/<id>/members/` — names the agent
    to invite into the channel. Declared as a real serializer so the
    OpenAPI schema (and the generated TS client) has a typed body."""
    agent_slug = serializers.CharField()


class StartConversationInputSerializer(serializers.Serializer):
    kind = serializers.ChoiceField(choices=ConversationKind.choices)
    #: The id the studio gave it while it was a draft, so a retry finds the same chat.
    id = serializers.UUIDField(required=False)
    # Empty is allowed now: a human↔human DM is a `one_to_one` with no
    # agents and one teammate in `extra_user_ids`.
    agent_slugs = serializers.ListField(
        child=serializers.CharField(), required=False, default=list,
    )
    project_id = serializers.CharField(required=False, allow_blank=True, default='')
    title = serializers.CharField(required=False, allow_blank=True, default='')
    topic = serializers.CharField(required=False, allow_blank=True, default='')
    extra_user_ids = serializers.ListField(
        child=serializers.CharField(), required=False, default=list,
    )
    # What the thread is about, when it is about one piece of work.
    # Two threads with the same roster on the same project are the same
    # conversation unless one of these separates them.
    sprint_id = serializers.CharField(
        required=False, allow_blank=True, default='',
        help_text=(
            'Scope the thread to this sprint. Asking about two sprints '
            'gives two conversations; asking with neither gives the '
            'ordinary one.'
        ),
    )
    task_id = serializers.CharField(
        required=False, allow_blank=True, default='',
        help_text='Scope the thread to this task instead.',
    )
    # A `hiring` thread is about a job on the company's workspace, never a project.
    organization_id = serializers.CharField(
        required=False, allow_blank=True, default='',
        help_text='The hiring workspace a `hiring` thread belongs to.',
    )
    job_id = serializers.CharField(
        required=False, allow_blank=True, default='',
        help_text="The job whose applicants a `hiring` thread is about.",
    )

    def validate(self, attrs: dict) -> dict:
        kind = attrs.get('kind')
        topic = (attrs.get('topic') or '').strip()
        if attrs.get('sprint_id') and attrs.get('task_id'):
            raise serializers.ValidationError({
                'task_id': 'A thread is about a sprint or a task, not both.',
            })
        if kind == ConversationKind.HIRING and not attrs.get('organization_id'):
            raise serializers.ValidationError({'organization_id': 'A hiring conversation belongs to a workspace.'})
        if kind == ConversationKind.HIRING and (attrs.get('project_id') or attrs.get('sprint_id') or attrs.get('task_id')):
            raise serializers.ValidationError({'job_id': 'A hiring conversation is about a job, not a project.'})
        if kind == ConversationKind.CHANNEL and not topic:
            raise serializers.ValidationError({
                'topic': 'A channel must declare a topic at creation.',
            })
        # A 1:1 needs a counterpart — either an agent or a teammate.
        if kind == ConversationKind.ONE_TO_ONE and not (
            attrs.get('agent_slugs') or attrs.get('extra_user_ids')
        ):
            raise serializers.ValidationError(
                'A direct message needs an agent or a teammate.',
            )
        return attrs
