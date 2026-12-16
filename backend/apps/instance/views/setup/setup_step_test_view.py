from drf_spectacular.utils import extend_schema
from rest_framework.response import Response

from apps.instance.serializers.setup import CheckFindingSerializer
from apps.instance.services.setup.step_probes import STEP_PROBES
from apps.instance.views.setup.setup_view import SetupView


class SetupStepTestView(SetupView):
    @extend_schema(
        operation_id='instance_setup_step_test', request=None, responses={200: CheckFindingSerializer}, tags=['instance'],
    )
    def post(self, request, step: str) -> Response:
        found = STEP_PROBES[self.step_in(STEP_PROBES)]().run()
        return Response(CheckFindingSerializer(found).data)
