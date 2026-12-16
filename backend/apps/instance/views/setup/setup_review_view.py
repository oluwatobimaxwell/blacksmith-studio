from drf_spectacular.utils import extend_schema
from rest_framework.response import Response

from apps.instance.serializers.setup import SetupReviewSerializer
from apps.instance.services.setup import SetupReview
from apps.instance.views.setup.setup_view import SetupView


class SetupReviewView(SetupView):
    @extend_schema(operation_id='instance_setup_review', responses={200: SetupReviewSerializer}, tags=['instance'])
    def get(self, request) -> Response:
        return Response(SetupReviewSerializer(SetupReview().build(self.check_context())).data)
