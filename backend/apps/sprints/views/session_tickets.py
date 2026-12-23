"""The tickets a codebase chat works: `GET|POST /project-sessions/<id>/tickets/`."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.decorators import action
from rest_framework.exceptions import NotFound
from rest_framework.request import Request
from rest_framework.response import Response

from apps.sprints.models import Task
from apps.sprints.serializers import TaskMessageSerializer
from apps.sprints.serializers.session_ticket import SessionTicketSerializer
from apps.sprints.serializers.session_ticket_input import SessionTicketInputSerializer
from apps.sprints.services.chats.session_tickets import SessionTickets
from apps.sprints.utils.mutation_attempt import MutationAttempt


class SessionTicketsMixin:
    """For `ProjectSessionViewSet`. The chat's tickets, and one of its project's handed to it to work, its brief sent as
    the person's message."""

    @extend_schema(methods=['GET'], responses={200: SessionTicketSerializer(many=True)})
    @extend_schema(methods=['POST'], request=SessionTicketInputSerializer, responses={201: TaskMessageSerializer})
    @action(detail=True, methods=['get', 'post'], url_path='tickets', pagination_class=None, filter_backends=[])
    def tickets(self, request: Request, pk: str | None = None) -> Response:
        session = self.get_object()
        if request.method == 'GET':
            return Response(SessionTicketSerializer(SessionTickets.of(session), many=True).data)
        body = SessionTicketInputSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        task = (
            Task.objects.select_related('sprint__project')
            .filter(pk=body.validated_data['task'], sprint__project=session.project)
            .first()
        )
        if task is None:
            raise NotFound('No such ticket on this project.')
        message = MutationAttempt.run(
            lambda: SessionTickets().hand_in(
                session=session,
                user=request.user,
                task=task,
                note=body.validated_data.get('note', ''),
                upload_ids=[str(each) for each in body.validated_data['upload_ids']],
            )
        )
        return Response(TaskMessageSerializer(message, context={'request': request}).data, status=201)
