"""Admin-scoped project-member assignment.

Endpoints (rooted at `/api/organizations/<uuid:org_id>/`):

  - GET    projects/<project_id>/members/                  — active roster
  - POST   projects/<project_id>/members/  {user_id}       — assign
  - DELETE projects/<project_id>/members/<membership_id>/  — remove

Reading the roster (GET) is a member-insight view, gated by the
project-scoped `can_view_project` capability — project owner OR
org owner / admin / instructor. Assigning and removing members is
project management, gated by `can_manage_project` — project owner
OR org owner / admin (instructor excluded). Both are widened from
the org-scoped originals so a plain project owner (who isn't
necessarily an org manager) can manage their own project's roster.

The project must live in the org from the URL; the assignee must
hold an active enrollment there. The HTTP layer only maps
`MembershipError` subclasses to typed 4xx codes — rules live in
`ProjectMembershipService`.
"""

from __future__ import annotations

from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.projects.models import Project, ProjectMembership
from apps.projects.permissions import (
    CanManageProjectPermission,
    CanViewProjectPermission,
)
from apps.projects.serializers import (
    AssignProjectMemberSerializer,
    ProjectMembershipSerializer,
)
from apps.projects.views.membership_actions import MembershipHttp


class _BaseProjectMemberView(APIView):
    permission_classes = [IsAuthenticated, CanManageProjectPermission]

    @staticmethod
    def _get_project(org_id, project_id) -> Project:
        return get_object_or_404(
            Project, pk=project_id, organization_id=org_id,
        )


class ProjectMemberListView(_BaseProjectMemberView):
    def get_permissions(self):
        # Reading the roster is a member-insight view — open to
        # project owner OR org owner / admin / instructor via
        # `can_view_project`. Assigning a member is project
        # management, so it stays owner+admin via `can_manage_project`.
        if self.request.method == 'POST':
            return [IsAuthenticated(), CanManageProjectPermission()]
        return [IsAuthenticated(), CanViewProjectPermission()]

    @extend_schema(responses={200: ProjectMembershipSerializer(many=True)})
    def get(self, request, org_id, project_id):
        memberships = self.roster(self._get_project(org_id, project_id))
        return Response(ProjectMembershipSerializer(memberships, many=True).data)

    @staticmethod
    def roster(project: Project):
        return (
            ProjectMembership.objects.active()
            .filter(project=project)
            .select_related('user', 'project')
            .order_by('created_at')
        )

    @extend_schema(
        request=AssignProjectMemberSerializer,
        responses={201: ProjectMembershipSerializer},
    )
    def post(self, request, org_id, project_id):
        project = self._get_project(org_id, project_id)
        return MembershipHttp.assign_response(
            project=project, data=request.data,
        )


class ProjectMemberDetailView(_BaseProjectMemberView):
    @extend_schema(responses={204: None})
    def delete(self, request, org_id, project_id, membership_id):
        project = self._get_project(org_id, project_id)
        membership = get_object_or_404(
            ProjectMembership, pk=membership_id, project=project,
        )
        return MembershipHttp.remove_response(membership)
