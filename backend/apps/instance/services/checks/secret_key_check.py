from django.conf import settings

from apps.instance.services.checks.check_finding import CheckFinding
from apps.instance.services.checks.check_group import CheckGroup
from apps.instance.services.checks.check_kind import CheckKind
from apps.instance.services.checks.instance_check import InstanceCheck


class SecretKeyCheck(InstanceCheck):
    key = 'secret_key'
    title = 'Secret key'
    group = CheckGroup.SERVER
    kind = CheckKind.REQUIRED

    def run(self, context):
        secret = settings.SECRET_KEY or ''
        if not secret or secret.startswith('django-insecure') or len(secret) < 32:
            return CheckFinding.failed(
                'The secret key is the default, or too short.',
                'Set DJANGO_SECRET_KEY in .env to a long random value (openssl rand -hex 32), then restart.',
            )
        return CheckFinding.passed('The secret key is set.')
