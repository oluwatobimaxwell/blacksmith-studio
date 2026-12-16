"""`GET /api/organizations/<org_id>/work-projects/` — the workspace's projects, a page at a time, most recently worked
on first, each as the overview shows it."""

from __future__ import annotations

from django.shortcuts import get_object_or_404
from rest_framework.generics import ListAPIView

from utils.capabilities import Capabilities

from apps.organizations.filters import WorkProjectFilter
from apps.organizations.models import Organization
from apps.organizations.serializers import WorkProjectListingSerializer
from apps.organizations.services import RecentProjects, VisibleProjects, WorkRows


class WorkProjectListView(ListAPIView):
    """Anyone who manages or is enrolled in the workspace; everybody else gets a 404. Someone who can run its projects
    sees all of them; anyone else, the ones they are on."""

    serializer_class = WorkProjectListingSerializer
    filterset_class = WorkProjectFilter

    def get_queryset(self):
        from apps.projects.models import Project

        if getattr(self, 'swagger_fake_view', False):
            return Project.objects.none()
        organization = get_object_or_404(Organization.objects.where_user_belongs(self.request.user), pk=self.kwargs['org_id'])
        sees_all = Capabilities(self.request).allows('can_manage_team_projects', organization=organization)
        return RecentProjects.ordered(VisibleProjects.of(self.request.user, organization, sees_all=sees_all))

    def list(self, request, *args, **kwargs):
        page = self.paginate_queryset(self.filter_queryset(self.get_queryset()))
        return self.get_paginated_response(self.get_serializer(WorkRows.build(page, request.user), many=True).data)
