import logging

from django.conf import settings

from services.developer.container.errors import ContainerError
from services.developer.container.launcher_engine import LauncherEngine

from apps.instance.services.checks.check_finding import CheckFinding
from apps.instance.services.checks.check_group import CheckGroup
from apps.instance.services.checks.check_kind import CheckKind
from apps.instance.services.checks.instance_check import InstanceCheck

logger = logging.getLogger(__name__)


class SandboxesCheck(InstanceCheck):
    """Agents write code in sandboxes the launcher starts through Docker."""

    key = 'sandboxes'
    title = 'Sandboxes'
    group = CheckGroup.SANDBOXES
    kind = CheckKind.RECOMMENDED
    timeout = 10

    def run(self, context):
        if not settings.AGENT_SANDBOXES_ENABLED:
            return CheckFinding.warning(
                'Sandboxes are off, so agents cannot write code.',
                'Set AGENT_SANDBOXES_ENABLED=true in .env, then restart.',
            )
        try:
            running, limit = LauncherEngine().capacity()
        except ContainerError:
            logger.warning('sandboxes check: the launcher failed', exc_info=True)
            return CheckFinding.warning(
                'The launcher did not answer.',
                'Start it (docker compose up -d launcher) and check LAUNCHER_TOKEN is the same for it and the backend.',
            )
        return CheckFinding.passed(f'The launcher answers, with {running} of {limit} sandboxes running.')
