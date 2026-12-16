"""`CheckoutLock` — one worker at a time in a project's checkout.

There is one directory per project, not one per run: `/workspace/<id>`.
Making it current is `git fetch` followed by `git reset --hard`, which
rewrites the working tree — and the agent reads that tree for the whole
of its run, not just at the start. Two passes on the same project
therefore corrupt each other silently: the second resets the tree while
the first is still reading it, and the first reviews a mixture without
anything failing.

Ordinary, not exotic. A reply and a review on the same project run
concurrently by design — replies were given their own worker precisely
so they would not queue behind reviews.

Scoped to the project, so different projects still run in parallel,
which is where the throughput actually is. One project becomes
one-at-a-time, which is what a single shared directory can honestly
support.

Redis rather than a Postgres advisory lock: the lock is held for the
length of an agent run, and an advisory lock would tie up a database
connection for minutes and vanish silently if that connection were
recycled. A key with a TTL survives connection churn and releases
itself when a worker dies mid-run.

Fails open. If Redis cannot be reached the run proceeds unguarded and
says so — refusing every review because the lock store blinked is a
worse outcome than the race it prevents, and it is the same posture
the presence set already takes.
"""

from __future__ import annotations

import logging
import os
import uuid
from contextlib import contextmanager
from typing import Any, Iterator

from django.conf import settings
from redis import Redis
from redis.exceptions import RedisError

__all__ = ['CheckoutBusy', 'CheckoutLock']

logger = logging.getLogger(__name__)

#: Longer than any run the sidecar will allow — its own ceiling plus
#: the clone that precedes it. A lock that outlives its holder is the
#: failure worth avoiding, and this is the number that decides how
#: long a project stays stuck after a worker is killed.
DEFAULT_TTL_SECONDS = int(
    os.environ.get('CLAUDE_CODE_TIMEOUT', '1800'),
) + 600

#: How long to wait for the holder before giving up. Zero: the caller
#: is a background task that can be retried, and a worker slot spent
#: blocking is a slot not spent on another project.
DEFAULT_WAIT_SECONDS = 0

#: `ValueError` is an address that is not Redis's, as a test run's is.
UNREACHABLE = (RedisError, OSError, ValueError)


class CheckoutBusy(Exception):
    """Another worker holds this project's checkout.

    Raised rather than answered, because the callers that care say
    something different about it than they say about a failure: a busy
    checkout is "come back in a moment", and the work is still
    entirely possible.
    """


class CheckoutLock:
    KEY_TEMPLATE = 'workspace:lock:{project_id}'

    def __init__(
        self,
        project_id: Any,
        *,
        client: Redis | None = None,
        ttl_seconds: int = DEFAULT_TTL_SECONDS,
    ) -> None:
        self._project_id = str(project_id)
        self._client = client
        self._ttl = ttl_seconds
        #: Whose lock this is. Only the holder may release it, so a
        #: run that overran its TTL cannot delete the lock a second
        #: worker has since taken.
        self._token = uuid.uuid4().hex

    @property
    def key(self) -> str:
        return self.KEY_TEMPLATE.format(project_id=self._project_id)

    @contextmanager
    def held(self) -> Iterator[bool]:
        """Hold the lock for the block, yielding whether it was won.

        Yields `False` rather than raising when another worker has it:
        the caller decides what a busy checkout means, and for a review
        that is "come back later", not "fail".
        """
        won = self.acquire()
        try:
            yield won
        finally:
            if won:
                self.release()

    def acquire(self) -> bool:
        """True when this worker may use the checkout.

        Also true when Redis is unreachable — see the module note on
        failing open.
        """
        try:
            taken = self._redis.set(
                self.key, self._token, nx=True, ex=self._ttl,
            )
        except UNREACHABLE:
            logger.warning(
                'checkout lock: unreachable — running %s unguarded',
                self._project_id, exc_info=True,
            )
            return True
        if not taken:
            logger.info(
                'checkout lock: %s is already in use', self._project_id,
            )
        return bool(taken)

    def release(self) -> None:
        """Release, but only if we still hold it.

        Checked rather than deleted outright: a run that overran the
        TTL no longer owns the key, and deleting it would drop the lock
        a second worker is relying on.
        """
        try:
            if self._redis.get(self.key) == self._token:
                self._redis.delete(self.key)
        except UNREACHABLE:
            logger.warning(
                'checkout lock: could not release %s — it will expire',
                self._project_id, exc_info=True,
            )

    def clear(self) -> None:
        """Drop the lock whoever holds it, once their worker was stopped
        and cannot release it."""
        try:
            self._redis.delete(self.key)
        except UNREACHABLE:
            logger.warning(
                'checkout lock: could not clear %s — it will expire',
                self._project_id, exc_info=True,
            )

    # ── internals ──────────────────────────────────────────────────

    @property
    def _redis(self) -> Redis:
        if self._client is None:
            url = (
                getattr(settings, 'PR_REVIEW_REDIS_URL', None)
                or settings.CELERY_BROKER_URL
            )
            self._client = Redis.from_url(url, decode_responses=True)
        return self._client
