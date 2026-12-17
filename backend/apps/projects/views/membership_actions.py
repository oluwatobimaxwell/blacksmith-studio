"""`MembershipHttp` — the one MembershipError→HTTP contract.

Both member-management surfaces (the org-admin views and the owner
actions on `ProjectViewSet`) orchestrate the same sequence around
`ProjectMembershipService`: validate the body, resolve the user, call
the service, translate `MembershipError` subclasses into typed error
codes. Sharing it here keeps the two surfaces' status codes and
`code` fields identical, so clients can branch on one contract.
"""

from __future__ import annotations

from django.shortcuts import get_object_or_404
from rest_framework import status as http_status
from rest_framework.response import Response

from apps.users.models import CustomUser

from apps.organizations.disciplines import DisciplineChange, Disciplines
from apps.projects.serializers import (
    AssignProjectMemberSerializer,
    MemberDisciplineChangeSerializer,
    ProjectMembershipSerializer,
)
from apps.projects.services import (
    AlreadyMember,
    CannotRemoveOwner,
    MembershipError,
    ProjectMembershipService,
    ProjectNotInTeamOrg,
    ProjectTakesNoMembers,
    UserNotEnrolled,
)


class MembershipHttp:
    _CONFLICT_CODES = {
        ProjectNotInTeamOrg: 'project_not_in_team_org',
        UserNotEnrolled: 'user_not_enrolled',
        AlreadyMember: 'already_member',
        CannotRemoveOwner: 'cannot_remove_owner',
        ProjectTakesNoMembers: 'project_takes_no_members',
    }

    @classmethod
    def error_response(cls, exc: MembershipError) -> Response:
        for exc_type, code in cls._CONFLICT_CODES.items():
            if isinstance(exc, exc_type):
                return Response(
                    {'detail': exc.said, 'code': code},
                    status=http_status.HTTP_409_CONFLICT,
                )
        return Response(
            {'detail': exc.said, 'code': 'membership_error'},
            status=http_status.HTTP_400_BAD_REQUEST,
        )

    @staticmethod
    def change_discipline_response(membership, data) -> Response:
        """A member given another discipline, with the focus it names."""
        organization_id = membership.project.organization_id
        body = MemberDisciplineChangeSerializer(data=data, context={'organization_id': organization_id})
        body.is_valid(raise_exception=True)
        DisciplineChange.apply(membership, Disciplines.of_workspace(organization_id).get(body.validated_data['discipline']))
        membership.save(update_fields=[*DisciplineChange.FIELDS, 'updated_at'])
        return Response(ProjectMembershipSerializer(membership).data)

    @classmethod
    def assign_response(cls, *, project, data) -> Response:
        body = AssignProjectMemberSerializer(data=data)
        body.is_valid(raise_exception=True)
        user = get_object_or_404(
            CustomUser, pk=body.validated_data['user_id'],
        )
        try:
            membership = ProjectMembershipService().assign(
                project=project, user=user,
            )
        except MembershipError as exc:
            return cls.error_response(exc)
        return Response(
            ProjectMembershipSerializer(membership).data,
            status=http_status.HTTP_201_CREATED,
        )

    @classmethod
    def remove_response(cls, membership) -> Response:
        try:
            ProjectMembershipService().remove(membership)
        except MembershipError as exc:
            return cls.error_response(exc)
        return Response(status=http_status.HTTP_204_NO_CONTENT)
