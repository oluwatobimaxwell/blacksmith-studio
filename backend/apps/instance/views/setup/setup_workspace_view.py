from drf_spectacular.utils import extend_schema
from rest_framework.response import Response

from apps.instance.serializers.setup import SetupStateSerializer, SetupWorkspaceSerializer
from apps.instance.services.setup import SetupState, WorkspaceStep
from apps.instance.views.setup.setup_view import SetupView


class SetupWorkspaceView(SetupView):
    @extend_schema(
        operation_id='instance_setup_workspace', request=SetupWorkspaceSerializer,
        responses={200: SetupStateSerializer}, tags=['instance'],
    )
    def put(self, request) -> Response:
        body = SetupWorkspaceSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        WorkspaceStep.save(body.validated_data['name'])
        return Response(SetupStateSerializer(SetupState.read()).data)
