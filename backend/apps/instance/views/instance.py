from drf_spectacular.utils import extend_schema
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.billing.mode import billing_mode
from apps.users.services import SignIn, SignUpPolicy
from utils.instance import Instance, InstanceValues

from apps.instance.serializers import InstanceSerializer
from apps.instance.services.setup import SetupProgress


class InstanceView(APIView):
    permission_classes = [AllowAny]
    authentication_classes: list = []

    @extend_schema(
        operation_id='instance_retrieve',
        responses={200: InstanceSerializer},
        description='How this deployment is set up: its billing mode, the apps it runs, the kinds of workspace it offers, how people sign in and the Firebase project, when it signs in with one.',
        tags=['instance'],
    )
    def get(self, request) -> Response:
        return Response(InstanceSerializer({
            'billing_mode': billing_mode(),
            'apps': [app.value for app in Instance.enabled_apps()],
            'workspace_kinds': list(Instance.workspace_kinds()),
            'firebase': {
                'api_key': InstanceValues.get('FIREBASE_API_KEY'),
                'auth_domain': InstanceValues.get('FIREBASE_AUTH_DOMAIN'),
                'project_id': InstanceValues.get('FIREBASE_PROJECT_ID'),
                'app_id': InstanceValues.get('FIREBASE_APP_ID'),
            },
            'sign_in_method': SignIn.method().value,
            'needs_setup': SetupProgress.needs_setup(),
            'sign_up_invite_only': SignUpPolicy.is_invite_only(),
        }).data)
