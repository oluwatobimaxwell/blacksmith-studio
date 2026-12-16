from django.conf import settings

from apps.instance.services.checks.check_finding import CheckFinding
from apps.instance.services.checks.check_group import CheckGroup
from apps.instance.services.checks.check_kind import CheckKind
from apps.instance.services.checks.instance_check import InstanceCheck


class DebugCheck(InstanceCheck):
    key = 'debug'
    title = 'Debug mode'
    group = CheckGroup.SERVER
    kind = CheckKind.REQUIRED

    def run(self, context):
        if settings.DEBUG:
            return CheckFinding.failed(
                'Debug mode is on, which shows code and settings to anyone who hits an error.',
                'Remove DJANGO_DEBUG from .env, then restart.',
            )
        return CheckFinding.passed('Debug mode is off.')
