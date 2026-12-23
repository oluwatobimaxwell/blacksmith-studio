from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.projects.access import ProjectAccess
from apps.sprints.flow.serializers import SwitchPlanSerializer
from apps.sprints.flow.services import DeliverySwitch
from apps.sprints.utils.mutation_attempt import MutationAttempt
from apps.sprints.views.sprint import _actor_from_request


class DeliverySwitchView(APIView):
    """`GET /flow/{project_id}/switch/`: every change moving the project to the other mode would make, and why it may
    not. `POST` makes them. Anyone on the project reads; somebody who plans its work switches."""

    permission_classes = [IsAuthenticated]

    @extend_schema(responses={200: SwitchPlanSerializer}, operation_id='flow_switch_preview')
    def get(self, request: Request, project_id) -> Response:
        project = ProjectAccess.require_project(request.user, project_id)
        return Response(SwitchPlanSerializer(DeliverySwitch().preview(user=request.user, project=project)).data)

    @extend_schema(request=None, responses={200: SwitchPlanSerializer}, operation_id='flow_switch')
    def post(self, request: Request, project_id) -> Response:
        project = ProjectAccess.require_project(request.user, project_id)
        plan = MutationAttempt.run(lambda: DeliverySwitch().switch(actor=_actor_from_request(request), project=project))
        return Response(SwitchPlanSerializer(plan).data)
