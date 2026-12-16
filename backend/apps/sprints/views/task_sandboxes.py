"""A ticket's sandboxes and their last readings: `GET /tasks/<id>/sandboxes/`."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.decorators import action
from rest_framework.request import Request
from rest_framework.response import Response

from apps.sandboxes.serializers import SandboxMachinesSerializer


class TaskSandboxesMixin:
    """For `TaskViewSet`: the machines the ticket's work ran on, for the
    page's first paint. The project's channel sends each change after."""

    @extend_schema(responses={200: SandboxMachinesSerializer})
    @action(detail=True, methods=['get'], url_path='sandboxes', pagination_class=None, filter_backends=[])
    def sandboxes(self, request: Request, pk: str | None = None) -> Response:
        """The ticket's sandboxes, newest first, each with its state, the
        work holding it, and its last CPU and memory reading."""
        from apps.sandboxes.services import SandboxMachines

        return Response(SandboxMachines().snapshot(self.get_object()))
