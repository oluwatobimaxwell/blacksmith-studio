"""A person's chats with a teammate on a project, and what they send them."""

from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers


from apps.sprints.models import ProjectSession, TaskRun
from apps.sprints.utils.enums import ProjectSessionKind
from apps.studio_apps.models import App
from apps.studio_apps.sources.app_icon_keeper import AppIconKeeper

__all__ = [
    'PostSessionMessageInputSerializer', 'ProjectSessionSerializer', 'SessionAppPickSerializer', 'SessionProjectSerializer', 'SessionTeammateSerializer',
    'SessionWithTeammateSerializer', 'StartSessionSerializer',
]


class SessionLatestRunSerializer(serializers.ModelSerializer):
    """What a chat's latest run says of where its session stands, as the studio's header reads it."""

    class Meta:
        model = TaskRun
        fields = ['state', 'phase', 'kind', 'end_asked_at']
        read_only_fields = fields


class SessionOriginSerializer(serializers.Serializer):
    """The plain chat a studio chat was started from."""

    id = serializers.UUIDField()
    title = serializers.CharField()


class SessionAppSerializer(serializers.Serializer):
    """The Studio app a chat works on."""

    id = serializers.UUIDField()
    name = serializers.CharField()
    #: Its icon as Studio keeps it; '' for one with none.
    logo_url = serializers.SerializerMethodField()

    def get_logo_url(self, obj: App) -> str:
        return AppIconKeeper.url_of(obj)


class ProjectSessionSerializer(serializers.ModelSerializer):
    #: Its latest run, where the chat was listed with it; null for a chat with no run, or read alone.
    latest_run = serializers.SerializerMethodField()
    #: The plain chat it was started from; null for one started in the studio.
    origin_conversation = SessionOriginSerializer(read_only=True, allow_null=True)
    #: The Studio apps the chat works on.
    apps = SessionAppSerializer(many=True, read_only=True)

    class Meta:
        model = ProjectSession
        fields = [
            'id', 'project', 'kind', 'agent_slug', 'title', 'branch', 'base_branch', 'github_pr_number', 'github_pr_url',
            'latest_run', 'origin_conversation', 'apps', 'created_at', 'updated_at',
        ]
        read_only_fields = fields

    @extend_schema_field(SessionLatestRunSerializer(allow_null=True))
    def get_latest_run(self, obj: ProjectSession) -> dict | None:
        return getattr(obj, 'latest_run', None)


class SessionProjectSerializer(serializers.Serializer):
    """Which project's chats, and of which kind: the list's query, and a new chat's body."""

    project = serializers.UUIDField()
    kind = serializers.ChoiceField(choices=ProjectSessionKind.choices, default=ProjectSessionKind.AGENT)


class StartSessionSerializer(SessionProjectSerializer):
    """A new chat's body: its project and kind, the plain chat it is started from, when it is, and what the studio's
    draft of it held: its id, so a retry finds the same chat, its base branch and its apps."""

    id = serializers.UUIDField(required=False)
    #: The branch its work starts from, chosen while it was a draft; '' for the repository's default.
    base_branch = serializers.CharField(required=False, allow_blank=True, default='')
    #: The Studio apps it works on too, chosen while it was a draft.
    apps = serializers.ListField(child=serializers.UUIDField(), required=False, default=list)
    origin_conversation = serializers.UUIDField(required=False, allow_null=True)


class SessionAppPickSerializer(serializers.Serializer):
    """A Studio app a chat is set to work on too."""

    app = serializers.UUIDField()


class SessionAppAddedSerializer(ProjectSessionSerializer):
    """The chat, with an app just added to it, and whether the app's `dev` starts now: only while the chat's machine is
    up; otherwise it waits for the chat to work again."""

    dev_started = serializers.SerializerMethodField()

    class Meta(ProjectSessionSerializer.Meta):
        fields = [*ProjectSessionSerializer.Meta.fields, 'dev_started']

    def get_dev_started(self, session: ProjectSession) -> bool:
        from apps.studio_apps.builds.app_builds import AppBuilds

        return AppBuilds.machine_up(session) is not None


class SessionTaskSerializer(SessionProjectSerializer):
    """A ticket of the project's dropped on its chats, to be worked in a new one."""

    task = serializers.UUIDField()
    #: What the person adds before it is handed over, said after the ticket.
    note = serializers.CharField(required=False, allow_blank=True, max_length=4000)
    #: Files sent with it, uploaded for the ticket before it is dropped, as its own chat's are.
    upload_ids = serializers.ListField(child=serializers.UUIDField(), required=False, default=list, max_length=10)


class SessionWithTeammateSerializer(serializers.Serializer):
    """A person's chats on a project with one teammate: the list's query, and a new chat's body."""

    project = serializers.UUIDField()
    agent_slug = serializers.CharField(max_length=64)
    #: Only chats of this kind, or a new one of it; left out, every kind, or a new one of the teammate's own.
    kind = serializers.ChoiceField(choices=ProjectSessionKind.choices, required=False)


class SessionTeammateSerializer(serializers.Serializer):
    """Who a code chat goes to."""

    agent_slug = serializers.CharField(max_length=64)


class PostSessionMessageInputSerializer(serializers.Serializer):
    body = serializers.CharField(max_length=16000, allow_blank=True, default='')
    #: Files already uploaded for this chat, sent with the message.
    upload_ids = serializers.ListField(child=serializers.UUIDField(), required=False, default=list)
    #: Design notes the message passes on: each one's picture goes with it, for the teammate to look at.
    design_note_ids = serializers.ListField(child=serializers.UUIDField(), required=False, default=list)
    #: The page it was sent from, `{'kind': …, …}` as its kind checks it: the teammate is told it.
    view = serializers.DictField(required=False)

    def validate_view(self, view: dict) -> dict:
        from apps.sprints.services.page_views import PageViews

        return PageViews.validate(view)
