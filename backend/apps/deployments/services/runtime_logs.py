"""`RuntimeLogs` — a deployed project's logs as it runs, followed on its server only while somebody reads them."""

from __future__ import annotations

import logging
import time
from typing import Any

from django.core.cache import cache
from redis.exceptions import RedisError

from apps.machines.services import AgentChannel
from apps.realtime_v2 import RealtimeBus
from utils.redis_client import redis_client
from utils.uuid_text import UuidText

from apps.deployments.errors import DeployRefused
from apps.deployments.models import Deployment
from apps.deployments.services.deployments import Deployments
from apps.deployments.services.environment_variables import EnvironmentVariables

__all__ = ['RuntimeLogs']

logger = logging.getLogger(__name__)

#: How long the runner follows for after each ask. Whoever reads asks again sooner, through `ASK_AGAIN_SECONDS`.
FOLLOW_SECONDS = 60
ASK_AGAIN_SECONDS = 40
#: Past this since the last ask, the runner has surely stopped: the next ask starts afresh with the newest lines.
FOLLOWING_SECONDS = FOLLOW_SECONDS + 10
#: Lines the runner sends first, from before somebody started reading.
TAIL = 300
#: Lines kept to read from, newest; older ones are let go.
KEEP_LINES = 2000
KEEP_SECONDS = 15 * 60
#: The deploys being followed, each until when: past it, the runner has surely stopped, and the next ask starts afresh.
#: Read too so a server's report reaches those watching what it runs.
FOLLOWED_KEY = 'deployments:runtime:followed'

#: The count of lines numbered so far, how many are kept, and those after the one asked after, read together so a trim
#: between them cannot shift what is sent; from the start of what is kept when the asker is ahead of the count.
READ_AFTER = """
local numbered = tonumber(redis.call('GET', KEYS[1]) or '0')
local kept = redis.call('LLEN', KEYS[2])
local after = tonumber(ARGV[1])
local start = 0
if after <= numbered then start = math.max(after - (numbered - kept), 0) end
return {numbered, kept, redis.call('LRANGE', KEYS[2], start, -1)}
"""


class RuntimeLogs:
    """Lines are numbered as they arrive, so a reader asks for those after the last it has. They are kept in a Redis list,
    whether it follows in a flag in the cache."""

    @classmethod
    def read(cls, deployment: Deployment, after: int) -> dict:
        """The lines after `after`, the number to ask after next, and how many after `after` were let go before they
        were read. Reading keeps its server following."""
        cls._keep_following(deployment)
        try:
            following, kept, lines = redis_client().register_script(READ_AFTER)(
                keys=[cls._next_key(deployment.pk), cls._lines_key(deployment.pk)], args=[after],
            )
        except (RedisError, OSError, ValueError):
            logger.warning('runtime logs: could not read %s', deployment.pk, exc_info=True)
            return {'cursor': after, 'lines': [], 'skipped': 0}
        following, first = int(following), int(following) - int(kept)
        # Ahead of what is kept: its runner started afresh, so from the start of it, nothing let go.
        skipped = 0 if after > following or not after else max(first - after, 0)
        return {'cursor': following, 'lines': list(lines), 'skipped': skipped}

    @classmethod
    def receive(cls, machine_id: Any, message: dict) -> None:
        """What a runner sends while it follows: kept only for a deploy on that machine, numbered and trimmed to the
        newest in one step, so lines arriving together are never lost."""
        deploy_id = str(message.get('id') or '')
        lines = [line for line in message.get('lines') or [] if isinstance(line, str)]
        if not lines or not UuidText.is_valid(deploy_id):
            return
        if not Deployment.objects.filter(pk=deploy_id, machine_id=machine_id).exists():
            return
        lines_key, next_key = cls._lines_key(deploy_id), cls._next_key(deploy_id)
        try:
            pipeline = redis_client().pipeline(transaction=True)
            pipeline.rpush(lines_key, *lines)
            pipeline.ltrim(lines_key, -KEEP_LINES, -1)
            pipeline.incrby(next_key, len(lines))
            pipeline.expire(lines_key, KEEP_SECONDS)
            pipeline.expire(next_key, KEEP_SECONDS)
            numbered = pipeline.execute()[2]
        except (RedisError, OSError, ValueError):
            logger.warning('runtime logs: could not keep lines for %s', deploy_id, exc_info=True)
            return
        RealtimeBus.runtime_log.publish(deploy_id, 'appended', cursor=int(numbered), lines=lines)

    @staticmethod
    def followed_near(machine_id: Any) -> list[Deployment]:
        """The deploys being followed that run on the machine's infrastructure, which the machine is a server of."""
        try:
            followed = [each.decode() if isinstance(each, bytes) else each for each in redis_client().zrangebyscore(FOLLOWED_KEY, time.time(), '+inf')]
        except (RedisError, OSError, ValueError):
            return []
        if not followed:
            return []
        return list(
            Deployment.objects.filter(pk__in=followed, machine__infrastructure__nodes=machine_id).select_related('machine').defer('log'),
        )

    @classmethod
    def keep_following(cls, deployment_id: Any) -> None:
        """While someone watches a deploy's logs: its server keeps following them, when it is the deploy being served."""
        if cache.get(cls._asked_key(deployment_id)):
            return
        deployment = Deployment.objects.filter(pk=deployment_id).first()
        if deployment is None:
            return
        try:
            cls._keep_following(Deployments.live(deployment))
        except DeployRefused:
            return

    @classmethod
    def _keep_following(cls, deployment: Deployment) -> None:
        """Asked at most every `ASK_AGAIN_SECONDS`, however many read. An ask after the runner stopped starts afresh,
        so the lines it sends first do not repeat ones kept from before."""
        if deployment.machine_id is None or not cache.add(cls._asked_key(deployment.pk), True, ASK_AGAIN_SECONDS):
            return
        now = time.time()
        try:
            client = redis_client()
            until = client.zscore(FOLLOWED_KEY, str(deployment.pk))
            if until is None or until < now:
                cls._forget(deployment.pk)
            client.zremrangebyscore(FOLLOWED_KEY, '-inf', now)
            client.zadd(FOLLOWED_KEY, {str(deployment.pk): now + FOLLOWING_SECONDS})
        except (RedisError, OSError, ValueError):
            logger.warning('runtime logs: could not note %s as followed', deployment.pk, exc_info=True)
        follow = {
            'id': str(deployment.pk), 'name': deployment.name, 'tail': TAIL, 'seconds': FOLLOW_SECONDS,
            'masked': cls._masked(deployment),
        }
        AgentChannel.send(deployment.machine_id, {'type': 'machine.logs_follow', 'follow': follow})

    @staticmethod
    def _masked(deployment: Deployment) -> list[str]:
        """The environment's secret values, which its logs must not show."""
        return [] if deployment.environment is None else EnvironmentVariables().secret_values(deployment.environment)

    @classmethod
    def _forget(cls, deploy_id: Any) -> None:
        try:
            redis_client().delete(cls._lines_key(deploy_id), cls._next_key(deploy_id))
        except (RedisError, OSError, ValueError):
            logger.warning('runtime logs: could not start %s afresh', deploy_id, exc_info=True)

    @staticmethod
    def _next_key(deploy_id: Any) -> str:
        return f'deployments:runtime:{deploy_id}:next'

    @staticmethod
    def _lines_key(deploy_id: Any) -> str:
        return f'deployments:runtime:{deploy_id}:lines'

    @staticmethod
    def _asked_key(deploy_id: Any) -> str:
        return f'deployments:runtime:{deploy_id}:asked'
