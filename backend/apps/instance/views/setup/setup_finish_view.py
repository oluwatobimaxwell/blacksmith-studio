from drf_spectacular.utils import extend_schema
from rest_framework.response import Response

from apps.instance.serializers.setup import SetupFinishedSerializer
from apps.instance.services.setup import SetupFinish
from apps.instance.views.setup.setup_view import SetupView


class SetupFinishView(SetupView):
    @extend_schema(
        operation_id='instance_setup_finish', request=None, responses={200: SetupFinishedSerializer}, tags=['instance'],
    )
    def post(self, request) -> Response:
        workspace = SetupFinish().finish(self.check_context())
        return Response(SetupFinishedSerializer({'workspace_id': workspace.pk}).data)
