from drf_spectacular.utils import extend_schema
from rest_framework.response import Response

from apps.instance.serializers.setup import SetupStateSerializer
from apps.instance.services.setup import SetupState
from apps.instance.views.setup.setup_view import SetupView


class SetupStateView(SetupView):
    """How far setup has got. The welcome page asks it to check the code."""

    @extend_schema(operation_id='instance_setup_state', responses={200: SetupStateSerializer}, tags=['instance'])
    def get(self, request) -> Response:
        return Response(SetupStateSerializer(SetupState.read()).data)
