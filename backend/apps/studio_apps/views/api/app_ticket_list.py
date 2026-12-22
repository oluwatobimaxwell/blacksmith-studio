"""`GET, POST /api/apps/<date>/tickets/`: the tickets of the token's project, and making one."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.generics import ListAPIView
from rest_framework.response import Response

from apps.sprints.models import Task
from apps.sprints.utils.task_ordering import TaskOrdering
from apps.studio_apps.filters.app_ticket_filter import AppTicketFilter
from apps.studio_apps.models import DataArea
from apps.studio_apps.serializers.api import AppTicketCreateSerializer, AppTicketSerializer
from apps.studio_apps.services.app_ticket_writer import AppTicketWriter
from apps.studio_apps.views.api.app_api_view import AppApiView

__all__ = ['AppTicketListView']


class AppTicketListView(AppApiView, ListAPIView):
    data_area = DataArea.TICKETS
    serializer_class = AppTicketSerializer
    queryset = Task.objects.select_related('sprint')
    project_field = 'sprint__project'
    filterset_class = AppTicketFilter

    def get_queryset(self):
        return AppTicketFilter.listed(TaskOrdering.ordered(super().get_queryset()), self.request.query_params)

    @extend_schema(request=AppTicketCreateSerializer, responses={201: AppTicketSerializer})
    def post(self, request, **kwargs):
        given = AppTicketCreateSerializer(data=request.data, context={'project': self.caller.project})
        given.is_valid(raise_exception=True)
        ticket = AppTicketWriter(self.caller).create(**given.validated_data)
        return Response(AppTicketSerializer(ticket).data, status=201)
