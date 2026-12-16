from drf_spectacular.utils import extend_schema
from rest_framework.response import Response

from apps.instance.serializers.setup import CheckResultSerializer
from apps.instance.services.setup import SystemCheckStep
from apps.instance.views.setup.setup_view import SetupView


class SetupChecksView(SetupView):
    @extend_schema(
        operation_id='instance_setup_checks', responses={200: CheckResultSerializer(many=True)}, tags=['instance'],
    )
    def get(self, request) -> Response:
        results = SystemCheckStep.run(self.check_context())
        return Response(CheckResultSerializer([result.as_dict() for result in results], many=True).data)
