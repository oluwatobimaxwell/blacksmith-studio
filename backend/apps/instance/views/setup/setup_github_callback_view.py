from drf_spectacular.utils import extend_schema
from rest_framework.response import Response

from apps.instance.serializers.setup import GithubCallbackSerializer, GithubInstalledSerializer
from apps.instance.services.setup import GithubAppSetup
from apps.instance.views.setup.setup_view import SetupView


class SetupGithubCallbackView(SetupView):
    @extend_schema(
        operation_id='instance_setup_github_callback', request=GithubCallbackSerializer,
        responses={200: GithubInstalledSerializer}, tags=['instance'],
    )
    def post(self, request) -> Response:
        body = GithubCallbackSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        install_url = GithubAppSetup().finish(**body.validated_data)
        return Response(GithubInstalledSerializer({'install_url': install_url}).data)
