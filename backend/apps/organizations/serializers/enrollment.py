from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.organizations.enums import TeamRole
from apps.organizations.models import Enrollment
from apps.organizations.services.team_roles import GIVEN_ROLES
from utils.display_name import display_name


class EnrollmentSerializer(serializers.ModelSerializer):
    user_email = serializers.SerializerMethodField()
    user_name = serializers.SerializerMethodField()
    user_avatar_url = serializers.SerializerMethodField()
    organization_name = serializers.CharField(
        source='organization.name', read_only=True,
    )
    organization_slug = serializers.SlugField(
        source='organization.slug', read_only=True,
    )
    #: The first project the invite puts them on, which its email and landing name.
    invited_to_project = serializers.SerializerMethodField()
    invited_to_project_name = serializers.SerializerMethodField()
    #: In a team workspace: owner, admin, billing or member.
    role = serializers.SerializerMethodField()

    class Meta:
        model = Enrollment
        fields = [
            'id',
            'role',
            'organization',
            'organization_name',
            'organization_slug',
            'user',
            'user_email',
            'user_name',
            'user_avatar_url',
            'invited_email',
            'status',
            'invited_at',
            'accepted_at',
            'invite_expires_at',
            'invited_to_project',
            'invited_to_project_name',
            'created_at',
        ]
        read_only_fields = [
            'id', 'organization', 'organization_name', 'organization_slug',
            'user', 'invited_at', 'accepted_at',
            'invite_expires_at', 'invited_to_project',
            'invited_to_project_name', 'created_at',
        ]

    def get_user_email(self, obj) -> str | None:
        return obj.user.email if obj.user_id else None

    def get_user_name(self, obj) -> str | None:
        return display_name(obj.user) if obj.user_id else None

    def get_user_avatar_url(self, obj) -> str:
        return obj.user.avatar_url if obj.user_id else ''

    @extend_schema_field(serializers.ChoiceField(choices=TeamRole.choices))
    def get_role(self, obj: Enrollment) -> str:
        from apps.organizations.services.team_roles import TeamRoles

        return TeamRoles().role_in_context(self.context, obj)

    @extend_schema_field(serializers.UUIDField(allow_null=True))
    def get_invited_to_project(self, obj) -> str | None:
        project = obj.invited_to_project
        return str(project.pk) if project else None

    def get_invited_to_project_name(self, obj) -> str | None:
        project = obj.invited_to_project
        return project.name if project else None


class InviteEnrollmentSerializer(serializers.Serializer):
    email = serializers.EmailField()
    # Optional: target the invite at one of the org's projects, so
    # acceptance seats the member on it in the same stroke.
    project_id = serializers.UUIDField(required=False, allow_null=True)
    # On a team workspace: what they are given on top of being a member when they accept.
    role = serializers.ChoiceField(choices=GIVEN_ROLES, required=False)


class MemberRoleInputSerializer(serializers.Serializer):
    """Body for `POST /organizations/<org>/members/<member_id>/role/`."""

    role = serializers.ChoiceField(choices=GIVEN_ROLES)


class BulkInviteEnrollmentSerializer(serializers.Serializer):
    file = serializers.FileField()


class AcceptEnrollmentInviteSerializer(serializers.Serializer):
    token = serializers.CharField()
