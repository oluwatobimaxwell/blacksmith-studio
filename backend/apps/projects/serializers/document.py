from django.contrib.auth import get_user_model
from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.users.serializers import ActorSerializer, UserBriefSerializer
from utils.models import TeamMate
from utils.stored_file_url_field import StoredFileUrlField

from apps.projects.artifacts import ArtifactFiles, ArtifactRefused, ArtifactTypes, ArtifactWriter
from apps.projects.models import DocumentFormat, ProjectDocument, ProjectDocumentQuerySet

User = get_user_model()


class DocumentReadReceiptSerializer(serializers.Serializer):
    user = UserBriefSerializer(read_only=True)
    last_read_at = serializers.DateTimeField(read_only=True)


class DocumentSprintSerializer(serializers.Serializer):
    """The sprint a doc is reading for."""

    id = serializers.UUIDField()
    number = serializers.IntegerField()
    name = serializers.CharField()


class ProjectDocumentSerializer(serializers.ModelSerializer):
    """The project-docs page consumes this for both list and detail.
    `kind_display` is the human label rendered as the eyebrow on the
    list card; `body` is markdown the FE renders via the existing
    `Markdown` atom. `is_read` is the model-side derivation: read
    flips back to unread whenever the doc is re-stamped.

    Content fields (`kind`, `format`, `title`, `summary`, `body`, `content`) the byline (`dated_on`,
    `byline_user`) and its `font` are writable —
    team members author and edit docs directly. Authorship, read state,
    and timestamps stay server-managed.
    """

    kind_display = serializers.CharField(
        source='get_kind_display',
        read_only=True,
    )
    created_by = UserBriefSerializer(source='created_by_user', read_only=True)
    is_read = serializers.SerializerMethodField()
    last_read_at = serializers.SerializerMethodField()
    read_by = serializers.SerializerMethodField()
    author = serializers.SerializerMethodField()
    sprint = serializers.SerializerMethodField()
    is_upcoming = serializers.SerializerMethodField()
    #: The uploaded file, when the doc is one; '' for a written doc.
    file_url = StoredFileUrlField(source='file')
    format_display = serializers.CharField(source='get_format_display', read_only=True)
    #: The type's content, in the shape its type takes; `body` is its readable text.
    content = serializers.JSONField(required=False)
    #: The byline under the title: its date and who it is by, falling back to when and by whom it was made.
    date = serializers.DateField(source='shown_date', read_only=True)
    byline = serializers.SerializerMethodField()
    content_files = serializers.SerializerMethodField()
    editor = serializers.SerializerMethodField()
    #: Whether the agent is in the middle of a turn asked from inside it.
    agent_working = serializers.BooleanField(read_only=True, default=False)
    #: Whether that turn is still waiting to start.
    agent_waiting = serializers.BooleanField(read_only=True, default=False)
    byline_user = serializers.PrimaryKeyRelatedField(
        queryset=User.objects.all(), allow_null=True, required=False, write_only=True
    )

    @extend_schema_field(ActorSerializer(allow_null=True))
    def get_author(self, obj: ProjectDocument):
        """Who wrote it, agent or person, in the one shape the app renders."""
        return ActorSerializer().to_representation(
            TeamMate(user=obj.created_by_user, agent_slug=obj.created_by_agent_slug)
        )

    @extend_schema_field(serializers.DictField(child=serializers.CharField()))
    def get_content_files(self, obj: ProjectDocument) -> dict[str, str]:
        """Links to the files its content names, such as a whiteboard's pictures, by the name the content gives
        them."""
        return ArtifactTypes.of(obj.format).content_files(obj)

    def get_editor(self, obj: ProjectDocument) -> str:
        """Which editor the app opens it in: its format, or `canvas` for a whiteboard in our own format."""
        return ArtifactTypes.of(obj.format).editor_name(obj)

    @extend_schema_field(ActorSerializer(allow_null=True))
    def get_byline(self, obj: ProjectDocument):
        return ActorSerializer().to_representation(obj.byline)

    @extend_schema_field(DocumentSprintSerializer(allow_null=True))
    def get_sprint(self, obj: ProjectDocument):
        return DocumentSprintSerializer(obj.sprint).data if obj.sprint_id else None

    def get_is_upcoming(self, obj: ProjectDocument) -> bool:
        """Reading for a sprint that has not started yet."""
        return obj.sprint_id is not None and obj.sprint.status in ProjectDocumentQuerySet.NOT_STARTED

    def _request_user(self):
        request = self.context.get('request') if self.context else None
        user = getattr(request, 'user', None)
        return user if user is not None and user.is_authenticated else None

    def get_is_read(self, obj: ProjectDocument) -> bool:
        user = self._request_user()
        return obj.is_read_by(user) if user else False

    def get_last_read_at(self, obj: ProjectDocument) -> str | None:
        user = self._request_user()
        receipt = obj.read_receipt_for(user) if user else None
        return receipt.last_read_at.isoformat() if receipt else None

    @extend_schema_field(DocumentReadReceiptSerializer(many=True))
    def get_read_by(self, obj: ProjectDocument):
        fresh = getattr(obj, 'fresh_read_receipts', None)
        if fresh is None:
            fresh = (
                obj.read_receipts.filter(last_read_at__gte=obj.updated_at)
                .select_related('user')
                .order_by('-last_read_at')
            )
        return DocumentReadReceiptSerializer(fresh, many=True).data

    def validate(self, attrs):
        """The artifact's type takes its content and body, and says what the document keeps of them: a new one only
        once its type may be made on the project. The project comes from the view: the document's, or the one a new
        document is made on."""
        project = self.instance.project if self.instance else self.context.get('project')
        format = self.instance.format if self.instance else attrs.get('format', DocumentFormat.DOC)
        content, body = attrs.pop('content', None), attrs.pop('body', None)
        try:
            kind = ArtifactTypes.of(format)
            if self.instance is None and project is not None:
                ArtifactTypes.check_new(format, project)
        except ArtifactRefused as exc:
            raise serializers.ValidationError({'format': [str(exc)]}) from exc
        writer = ArtifactWriter(user=self._request_user(), project=project)
        try:
            kept = kind.write(content=content, body=body, current=self.instance, writer=writer)
        except ArtifactRefused as exc:
            raise serializers.ValidationError({'content': [str(exc)]}) from exc
        return {**attrs, **kept.fields()}

    def update(self, instance: ProjectDocument, validated_data):
        """A file the save moved off leaves the bucket once the save is kept."""
        old = instance.file.name
        instance = super().update(instance, validated_data)
        ArtifactFiles().discard_replaced(old, instance.file.name)
        return instance

    def validate_byline_user(self, value):
        """A doc is by somebody on its project."""
        project = self.instance.project if self.instance else self.context.get('project')
        if value is not None and not project.memberships.active().filter(user=value).exists():
            raise serializers.ValidationError('Pick someone on this project.')
        return value

    def validate_title(self, value: str) -> str:
        if not (value or '').strip():
            raise serializers.ValidationError('A document needs a title.')
        return value.strip()

    class Meta:
        model = ProjectDocument
        fields = [
            'id',
            'project',
            'kind',
            'kind_display',
            'format',
            'format_display',
            'title',
            'summary',
            'body',
            'content',
            'content_origin',
            'created_by_user',
            'created_by',
            'created_by_agent_slug',
            'is_read',
            'last_read_at',
            'read_by',
            'author',
            'dated_on',
            'font',
            'date',
            'byline',
            'byline_user',
            'sprint',
            'is_upcoming',
            'file_url',
            'content_files',
            'editor',
            'agent_working',
            'agent_waiting',
            'original_name',
            'content_type',
            'size',
            'created_at',
            'updated_at',
        ]
        read_only_fields = [
            'id',
            'project',
            'kind_display',
            'format_display',
            'content_origin',
            'created_by_user',
            'created_by',
            'created_by_agent_slug',
            'is_read',
            'last_read_at',
            'read_by',
            'author',
            'sprint',
            'is_upcoming',
            'file_url',
            'content_files',
            'editor',
            'agent_working',
            'agent_waiting',
            'original_name',
            'content_type',
            'size',
            'created_at',
            'updated_at',
        ]


class ProjectDocumentKindSerializer(serializers.Serializer):
    """Companion shape for the `/document-kinds/` action — lets the FE
    render the empty-state list of canonical slots without hardcoding
    the enum on its side."""

    kind = serializers.CharField()
    label = serializers.CharField()
