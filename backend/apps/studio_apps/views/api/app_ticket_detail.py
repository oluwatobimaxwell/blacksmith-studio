"""`GET, PATCH /api/apps/<date>/tickets/<id>/`: one ticket of the token's project, and changing it."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.generics import RetrieveAPIView
from rest_framework.response import Response

from apps.sprints.models import Task
from apps.studio_apps.models import DataArea
from apps.studio_apps.serializers.api import AppTicketSerializer, AppTicketUpdateSerializer
from apps.studio_apps.services.app_ticket_writer import AppTicketWriter
from apps.studio_apps.views.api.app_api_view import AppApiView

__all__ = ['AppTicketDetailView']


class AppTicketDetailView(AppApiView, RetrieveAPIView):
    data_area = DataArea.TICKETS
    serializer_class = AppTicketSerializer
    queryset = Task.objects.select_related('sprint')
    project_field = 'sprint__project'

    @extend_schema(request=AppTicketUpdateSerializer, responses={200: AppTicketSerializer})
    def patch(self, request, pk, **kwargs):
        given = AppTicketUpdateSerializer(data=request.data)
        given.is_valid(raise_exception=True)
        ticket = AppTicketWriter(self.caller).update(self.get_object(), **given.validated_data)
        return Response(AppTicketSerializer(ticket).data)
