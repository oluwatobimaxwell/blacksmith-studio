from drf_spectacular.utils import extend_schema
from rest_framework.response import Response

from apps.instance.serializers.setup import SetupValuesSerializer, StepValueSerializer
from apps.instance.services.setup import StepValues
from apps.instance.services.setup.step_settings import STEP_SETTINGS
from apps.instance.views.setup.setup_view import SetupView


class SetupStepValuesView(SetupView):
    """A step that saves values: its values to show, and saving them."""

    @extend_schema(
        operation_id='instance_setup_step_values', responses={200: StepValueSerializer(many=True)}, tags=['instance'],
    )
    def get(self, request, step: str) -> Response:
        return Response(StepValueSerializer(StepValues.read(self.step_in(STEP_SETTINGS)), many=True).data)

    @extend_schema(
        operation_id='instance_setup_step_save', request=SetupValuesSerializer,
        responses={200: StepValueSerializer(many=True)}, tags=['instance'],
    )
    def put(self, request, step: str) -> Response:
        body = SetupValuesSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        StepValues.save(self.step_in(STEP_SETTINGS), body.validated_data['values'])
        return Response(StepValueSerializer(StepValues.read(self.step_in(STEP_SETTINGS)), many=True).data)
