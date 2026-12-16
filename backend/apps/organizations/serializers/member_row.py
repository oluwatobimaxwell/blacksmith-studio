"""A member of the organisation as every members list shows them: who they are, how they stand, and the projects
they are on. Plain (non-model): the rows are enrollments with `state` annotated on by the database, so the filter,
the counts and the rows can never disagree about what somebody is."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.organizations.enums import TeamRole
from apps.organizations.serializers.member_project_ref import MemberProjectRefSerializer


class MemberRowSerializer(serializers.Serializer):
    """`last_active_at` is when they last did something here — moved a
    ticket, pushed to a pull request, answered a review, said
    something, sat on a call — over all time rather than the requested
    window, because a manager needs to know somebody has been quiet
    for eleven days and a window-bounded answer cannot say it."""

    user_id = serializers.IntegerField(allow_null=True)
    member_id = serializers.CharField(source='id')
    name = serializers.SerializerMethodField()
    email = serializers.SerializerMethodField()
    avatar_url = serializers.SerializerMethodField()
    #: `invited`, `never`, `quiet` or `working`.
    state = serializers.CharField()
    status = serializers.CharField()
    invited_at = serializers.DateTimeField(allow_null=True)
    accepted_at = serializers.DateTimeField(allow_null=True)
    last_active_at = serializers.DateTimeField(allow_null=True)
    projects = MemberProjectRefSerializer(many=True)
    #: In a team workspace: owner, admin, billing or member.
    role = serializers.SerializerMethodField()

    @extend_schema_field(serializers.ChoiceField(choices=TeamRole.choices))
    def get_role(self, row) -> str:
        from apps.organizations.services.team_roles import TeamRoles

        return TeamRoles().role_in_context(self.context, row)

    def get_name(self, row) -> str:
        user = row.user
        full_name = f'{user.first_name} {user.last_name}'.strip() if user else ''
        return full_name or self.get_email(row) or 'Member'

    def get_email(self, row) -> str:
        return (row.user.email if row.user else '') or row.invited_email or ''

    def get_avatar_url(self, row) -> str:
        return row.user.avatar_url if row.user else ''
