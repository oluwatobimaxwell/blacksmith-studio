from rest_framework import serializers

from apps.github.models import GithubConnection
from apps.github.services.repo_name import RepoName

__all__ = [
    'GithubConnectionSerializer',
    'OauthUrlSerializer',
    'ConnectInputSerializer',
    'GithubInstallationSerializer',
    'GithubInstallUrlSerializer',
    'GithubRepoSerializer',
    'CreateGithubRepoSerializer',
    'GithubOrgSerializer',
    'RepoAvailabilityQuerySerializer',
    'RepoAvailabilitySerializer',
]


class GithubConnectionSerializer(serializers.ModelSerializer):
    class Meta:
        model = GithubConnection
        fields = [
            'id',
            'github_user_id',
            'github_username',
            'github_avatar_url',
            'scope',
            'created_at',
        ]
        read_only_fields = fields


class OauthUrlSerializer(serializers.Serializer):
    authorize_url = serializers.CharField()


class ConnectInputSerializer(serializers.Serializer):
    code = serializers.CharField()
    state = serializers.CharField()
    # The redirect URI the FE used when minting the authorize URL —
    # GitHub requires the value passed to `exchange_code` to match
    # exactly. Optional so existing single-callback flows keep
    # working.
    redirect_uri = serializers.CharField(required=False, allow_blank=True)


class GithubInstallationSerializer(serializers.Serializer):
    """Whether the App is on the caller's own account, and where to
    put it there. `install_url` is blank when no App is configured."""

    installed = serializers.BooleanField()
    install_url = serializers.CharField(allow_blank=True)


class GithubInstallUrlSerializer(serializers.Serializer):
    """Where to install the App for a project. Blank when no App is
    configured."""

    install_url = serializers.CharField(allow_blank=True)


class GithubRepoSerializer(serializers.Serializer):
    id = serializers.CharField()
    name = serializers.CharField()
    full_name = serializers.CharField()
    visibility = serializers.CharField()
    language = serializers.CharField(allow_null=True, allow_blank=True)
    pushed_at = serializers.CharField(allow_null=True, allow_blank=True)
    description = serializers.CharField(allow_null=True, allow_blank=True)
    # The project in the workspace already built on this repo, when
    # the listing was asked about one. Blank when the repo is free.
    linked_project_name = serializers.CharField(
        allow_blank=True, required=False, default='',
    )


class RepoAvailabilityQuerySerializer(serializers.Serializer):
    name = serializers.RegexField(RepoName.new_name_pattern(), max_length=100)
    #: The account or organisation it would be created on; blank is
    #: their own account.
    owner = serializers.CharField(required=False, allow_blank=True, max_length=39, default='')


class RepoAvailabilitySerializer(serializers.Serializer):
    name = serializers.CharField()
    is_available = serializers.BooleanField()
    # The nearest free variant when the name is taken; blank when none
    # of the first few are.
    suggestion = serializers.CharField(allow_blank=True)


class CreateGithubRepoSerializer(serializers.Serializer):
    """What we need to make a repo: a name, and whether it is
    private. Nothing else is asked because nothing else blocks the
    reader from getting on with setup."""

    # `RepoName` owns what GitHub accepts in a path segment.
    name = serializers.RegexField(
        RepoName.segment_pattern(),
        max_length=100,
        error_messages={
            'invalid': (
                'Use letters, numbers, dots, dashes or underscores.'
            ),
        },
    )
    private = serializers.BooleanField(default=True)
    description = serializers.CharField(
        required=False, allow_blank=True, max_length=350, default='',
    )
    #: An organisation to create it in, one Blacksmith is installed on.
    #: Blank, or their own login, is their own account.
    owner = serializers.CharField(required=False, allow_blank=True, max_length=39, default='')


class GithubOrgSerializer(serializers.Serializer):
    id = serializers.CharField()
    login = serializers.CharField()
    avatar_url = serializers.CharField(allow_blank=True)
