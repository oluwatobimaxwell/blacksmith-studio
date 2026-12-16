from drf_spectacular.utils import extend_schema
from rest_framework.response import Response

from apps.instance.serializers.setup import GithubManifestSerializer, GithubStartSerializer
from apps.instance.services.setup import GithubAppSetup
from apps.instance.views.setup.setup_view import SetupView


class SetupGithubStartView(SetupView):
    @extend_schema(
        operation_id='instance_setup_github_start', request=GithubStartSerializer,
        responses={200: GithubManifestSerializer}, tags=['instance'],
    )
    def post(self, request) -> Response:
        body = GithubStartSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        return Response(GithubManifestSerializer(GithubAppSetup().start(body.validated_data['organization'])).data)
