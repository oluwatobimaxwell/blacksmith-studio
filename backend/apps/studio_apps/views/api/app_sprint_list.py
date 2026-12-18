"""`GET /api/apps/<date>/sprints/`: the sprints of the token's project, the backlog first."""

from __future__ import annotations

from rest_framework.generics import ListAPIView

from apps.sprints.filters.sprint import SprintFilter
from apps.sprints.models import Sprint
from apps.studio_apps.models import DataArea
from apps.studio_apps.serializers.api import AppSprintSerializer
from apps.studio_apps.views.api.app_api_view import AppApiView

__all__ = ['AppSprintListView']


class AppSprintListView(AppApiView, ListAPIView):
    """Part of tickets: what an app reads to find a ticket's sprint or to add one."""

    data_area = DataArea.TICKETS
    serializer_class = AppSprintSerializer
    queryset = Sprint.with_backlog.order_by('-is_backlog', '-number')
    filterset_class = SprintFilter
