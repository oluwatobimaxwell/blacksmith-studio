"""Message serializers."""

from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.users.serializers import UserBriefSerializer
from utils.stored_file_url_field import StoredFileUrlField

from apps.ai.message_extras import MessageExtras
from apps.ai.models import Message, MessageAttachment
from apps.ai.serializers.check_request import CheckAnswerSerializer, CheckRequestSerializer


class MessageAttachmentSerializer(serializers.ModelSerializer):
    url = StoredFileUrlField(source='file')

    class Meta:
        model = MessageAttachment
        fields = [
            'id', 'original_name', 'content_type', 'size', 'url',
            'created_at',
        ]
        read_only_fields = fields


class MessageSerializer(serializers.ModelSerializer):
    # Content + attachments are blanked for an unsent (soft-deleted)
    # message so its text never reaches the client again — the FE
    # renders a tombstone off `is_deleted` instead.
    content_blocks = serializers.SerializerMethodField()
    attachments = serializers.SerializerMethodField()
    check_request = serializers.SerializerMethodField()
    check_answer = serializers.SerializerMethodField()
    # Slug of the agent who actually produced this assistant turn.
    # `produced_by_run` carries an FK id; the FE needs the slug to
    # render the right avatar/name per-bubble — especially in
    # multi-agent channels where each turn can come from a different
    # agent. Empty string for user/tool-result messages.
    sender_agent_slug = serializers.SerializerMethodField()
    # Identity of the human who sent this turn — lets a teammate's
    # message render with THEIR name/avatar in a shared channel,
    # instead of collapsing to "you". Null for agent/tool turns.
    sender = serializers.SerializerMethodField()
    # True once the sender has unsent this turn — drives the FE
    # tombstone. `edited_at` is non-null after an in-place edit.
    is_deleted = serializers.BooleanField(read_only=True)

    class Meta:
        model = Message
        fields = [
            'id', 'role', 'content_blocks', 'sender_user', 'sender',
            'produced_by_run', 'sender_agent_slug',
            'stop_reason', 'input_tokens', 'output_tokens', 'created_at',
            'edited_at', 'is_deleted', 'attachments',
            'tool_cards', 'check_request', 'check_answer',
        ]
        read_only_fields = fields

    def get_fields(self) -> dict:
        return {**super().get_fields(), **MessageExtras.fields()}

    @staticmethod
    def get_content_blocks(obj: Message) -> list:
        return [] if obj.is_deleted else obj.content_blocks

    def get_attachments(self, obj: Message) -> list:
        if obj.is_deleted:
            return []
        return MessageAttachmentSerializer(
            obj.attachments.all(), many=True, context=self.context,
        ).data

    @extend_schema_field(CheckRequestSerializer(allow_null=True))
    def get_check_request(self, obj: Message) -> dict | None:
        """The check this reply asked the learner to make, if any."""
        if obj.is_deleted:
            return None
        request = next((claim.request for claim in obj.claim_checks.all() if hasattr(claim, 'request')), None)
        return CheckRequestSerializer(request).data if request else None

    @extend_schema_field(CheckAnswerSerializer(allow_null=True))
    def get_check_answer(self, obj: Message) -> dict | None:
        """The check request this message answers, if it answers one."""
        answer = getattr(obj, 'check_answer', None) if not obj.is_deleted else None
        return CheckAnswerSerializer(answer).data if answer else None

    @staticmethod
    def get_sender_agent_slug(obj: Message) -> str:
        run = obj.produced_by_run
        return run.agent_slug if run else ''

    @staticmethod
    def get_sender(obj: Message) -> dict | None:
        if obj.sender_user_id is None:
            return None
        return UserBriefSerializer(obj.sender_user).data


class SendMessageInputSerializer(serializers.Serializer):
    """Body for POST /api/ai/conversations/<id>/messages/.

    Accepts multipart with optional `attachments` files.
    """

    #: Caps on what one turn may carry. Without them a single oversized
    #: upload holds a worker for the length of the read, and the agent
    #: turn behind it pays for the file on every subsequent message.
    MAX_ATTACHMENTS = 10
    MAX_ATTACHMENT_BYTES = 20 * 1024 * 1024

    content = serializers.CharField(allow_blank=True, default='')
    target_agent_slug = serializers.CharField(
        required=False, allow_blank=True, default='',
    )
    attachments = serializers.ListField(
        child=serializers.FileField(),
        required=False,
        default=list,
    )
    #: The page it is sent from, `{'kind': …, …}`, as JSON text in a multipart body: the agent is told it.
    view = serializers.JSONField(required=False, binary=True, default=dict)

    def validate_view(self, value: dict) -> dict:
        if not value:
            return {}
        if not isinstance(value, dict):
            raise serializers.ValidationError('view must be an object.')
        from apps.sprints.services.page_views import PageViews

        return PageViews.validate(value)

    def validate_attachments(self, value: list) -> list:
        if len(value) > self.MAX_ATTACHMENTS:
            raise serializers.ValidationError(
                f'A message can carry at most {self.MAX_ATTACHMENTS} '
                f'attachments; this one has {len(value)}.',
            )
        limit_mb = self.MAX_ATTACHMENT_BYTES // (1024 * 1024)
        for f in value:
            size = int(getattr(f, 'size', 0) or 0)
            if size > self.MAX_ATTACHMENT_BYTES:
                name = getattr(f, 'name', '') or 'attachment'
                raise serializers.ValidationError(
                    f'{name} is {size / (1024 * 1024):.1f} MB — the limit '
                    f'is {limit_mb} MB per file.',
                )
        return value

    def validate(self, attrs: dict) -> dict:
        content = (attrs.get('content') or '').strip()
        attachments = attrs.get('attachments') or []
        if not content and not attachments:
            raise serializers.ValidationError(
                'A message must include either text or at least one '
                'attachment.',
            )
        return attrs


class EditMessageInputSerializer(serializers.Serializer):
    """Body for PATCH /api/ai/conversations/<id>/messages/<message_id>/.

    An edit must keep some text — clearing a message is "unsend"
    (DELETE), not an empty edit.
    """

    content = serializers.CharField()

    def validate_content(self, value: str) -> str:
        if not (value or '').strip():
            raise serializers.ValidationError(
                'An edited message still needs text.',
            )
        return value


class RetryMessageInputSerializer(serializers.Serializer):
    """Body for POST /api/ai/conversations/<id>/messages/<message_id>/.

    Empty body retries the message as-is; `content` rewrites its text
    first ("edit and retry").
    """

    content = serializers.CharField(required=False, allow_blank=True, default='')
