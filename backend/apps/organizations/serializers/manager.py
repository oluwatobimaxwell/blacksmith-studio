from rest_framework import serializers

from apps.organizations.enums import ManagerRole
from apps.organizations.models import OrganizationManager
from utils.capabilities.org.can_manage_jobs import CanManageJobs
from utils.capabilities.org.can_manage_programs import CanManagePrograms

from utils.display_name import display_name


class OrganizationManagerSerializer(serializers.ModelSerializer):
    user_email = serializers.SerializerMethodField()
    user_name = serializers.SerializerMethodField()
    user_avatar_url = serializers.SerializerMethodField()
    #: Whether their role lets them run programs or hire for jobs, so a
    #: picker offers only people the server would accept.
    can_manage_programs = serializers.SerializerMethodField()
    can_manage_jobs = serializers.SerializerMethodField()

    class Meta:
        model = OrganizationManager
        fields = [
            'id',
            'organization',
            'user',
            'user_email',
            'user_name',
            'user_avatar_url',
            'invited_email',
            'role',
            'status',
            'invited_at',
            'accepted_at',
            'invite_expires_at',
            'created_at',
            'can_manage_programs',
            'can_manage_jobs',
        ]
        read_only_fields = [
            'id', 'organization', 'user', 'invited_at', 'accepted_at',
            'invite_expires_at', 'created_at',
        ]

    def get_can_manage_programs(self, obj) -> bool:
        return CanManagePrograms().evaluate_for_manager(obj).state

    def get_can_manage_jobs(self, obj) -> bool:
        return CanManageJobs().evaluate_for_manager(obj).state

    def get_user_email(self, obj) -> str | None:
        return obj.user.email if obj.user_id else None

    def get_user_name(self, obj) -> str | None:
        return display_name(obj.user) if obj.user_id else None

    def get_user_avatar_url(self, obj) -> str:
        return obj.user.avatar_url if obj.user_id else ''


class InviteManagerSerializer(serializers.Serializer):
    email = serializers.EmailField()
    role = serializers.ChoiceField(choices=ManagerRole.choices)


class UpdateManagerRoleSerializer(serializers.Serializer):
    role = serializers.ChoiceField(choices=ManagerRole.choices)


class AcceptManagerInviteSerializer(serializers.Serializer):
    token = serializers.CharField()
