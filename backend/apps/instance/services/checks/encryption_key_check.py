from django.conf import settings

from apps.instance.services.checks.check_finding import CheckFinding
from apps.instance.services.checks.check_group import CheckGroup
from apps.instance.services.checks.check_kind import CheckKind
from apps.instance.services.checks.instance_check import InstanceCheck


class EncryptionKeyCheck(InstanceCheck):
    key = 'encryption_key'
    title = 'Encryption key'
    group = CheckGroup.SERVER
    kind = CheckKind.REQUIRED

    def run(self, context):
        if not getattr(settings, 'FIELD_ENCRYPTION_KEY', ''):
            return CheckFinding.failed(
                'No encryption key is set, so saved secrets depend on the secret key.',
                'Set FIELD_ENCRYPTION_KEY in .env (python -c "from cryptography.fernet import Fernet; '
                'print(Fernet.generate_key().decode())"), then restart. Keep it: saved secrets cannot be read without it.',
            )
        return CheckFinding.passed('Saved secrets are encrypted with their own key.')
