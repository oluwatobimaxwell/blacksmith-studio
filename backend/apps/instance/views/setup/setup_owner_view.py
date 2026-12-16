from drf_spectacular.utils import extend_schema
from rest_framework.response import Response

from apps.instance.serializers.setup import SetupOwnerSerializer, SetupStateSerializer
from apps.instance.services.setup import OwnerAccount, SetupState
from apps.instance.views.setup.setup_view import SetupView


class SetupOwnerView(SetupView):
    @extend_schema(
        operation_id='instance_setup_owner', request=SetupOwnerSerializer, responses={200: SetupStateSerializer},
        tags=['instance'],
    )
    def post(self, request) -> Response:
        body = SetupOwnerSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        OwnerAccount().create(**body.validated_data)
        return Response(SetupStateSerializer(SetupState.read()).data)
