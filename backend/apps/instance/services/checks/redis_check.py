import logging

from utils.redis_client import redis_client

from apps.instance.services.checks.check_finding import CheckFinding
from apps.instance.services.checks.check_group import CheckGroup
from apps.instance.services.checks.check_kind import CheckKind
from apps.instance.services.checks.instance_check import InstanceCheck

logger = logging.getLogger(__name__)


class RedisCheck(InstanceCheck):
    key = 'redis'
    title = 'Redis'
    group = CheckGroup.QUEUES
    kind = CheckKind.REQUIRED

    def run(self, context):
        try:
            redis_client().ping()
        except Exception:  # noqa: BLE001 — any failure is the finding
            logger.warning('redis check: ping failed', exc_info=True)
            return CheckFinding.failed(
                'Redis did not answer.',
                'Start it: docker compose up -d redis. Check REDIS_URL in .env names it.',
            )
        return CheckFinding.passed('Redis answers.')
