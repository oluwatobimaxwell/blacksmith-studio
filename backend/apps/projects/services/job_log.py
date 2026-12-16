"""`JobLog` — the console of a long job, live, and nothing more.

Some jobs in this product take minutes with nothing to show, and the
only honest thing to put in front of somebody waiting is what the job
is actually printing. `blacksmith init` is the first: a cold npm cache
is three minutes of real work that looks identical to a hang.

**Redis, not a table.** These lines are interesting while they scroll
and meaningless an hour later — nobody will ever ask for last week's.
The durable half of the story is already stored where it belongs:
`Build.scaffold_state` and `Build.scaffold_error` say what happened and
why, permanently, on the row that owns the run. This is only the
screen, so it lives in a capped list with a TTL and expires itself.

Modelled on `ReviewPresence`, which answers the same question for a
running review — a long job whose state a freshly-opened tab has to be
able to render. Redis rather than memory because the worker and the
web process are different processes: a list on either side is
invisible to the other.

It lives with projects because every part of it is project-scoped: the
key, the access gate, and the channel it publishes on. `kind` is what
makes it serve more than one job, and a second job needs no more than
a name.

Best-effort throughout. Redis being unreachable degrades the console to
showing nothing, which is the right failure — it must never be what
stops a build.
"""

from __future__ import annotations

import logging
from dataclasses import dataclass, field

from redis import Redis
from redis.exceptions import RedisError

from utils.redis_client import redis_client

from apps.projects.services.job_log_publisher import JobLogPublisher

__all__ = ['JobLog', 'JobLogSnapshot', 'JobState']

logger = logging.getLogger(__name__)

#: Long enough to still be there when somebody comes back from making
#: tea, short enough that nothing needs sweeping up.
DEFAULT_TTL_SECONDS = 60 * 60

#: What a console keeps. A reader scrolls back a screen or two, not
#: through an npm install; past this the oldest lines fall off the
#: front, which is what a terminal does anyway.
MAX_LINES = 500


class JobState:
    RUNNING = 'running'
    DONE = 'done'
    FAILED = 'failed'


@dataclass(frozen=True, slots=True)
class JobLogSnapshot:
    """Everything a tab opening mid-run needs to draw the console."""

    state: str = JobState.RUNNING
    reason: str = ''
    lines: list[str] = field(default_factory=list)


class JobLog:
    """One job's console, keyed by project and kind.

    `kind` is a plain string — `scaffold`, and whatever comes next.
    A new job needs no change here beyond picking a name.
    """

    KEY_TEMPLATE = 'job_log:{project_id}:{kind}'

    def __init__(
        self,
        *,
        project_id,
        kind: str,
        client: Redis | None = None,
        publisher: JobLogPublisher | None = None,
        ttl_seconds: int = DEFAULT_TTL_SECONDS,
    ) -> None:
        self._project_id = str(project_id)
        self._kind = kind
        self._client = client
        self._publisher = publisher or JobLogPublisher()
        self._ttl = ttl_seconds

    @property
    def key(self) -> str:
        return self.KEY_TEMPLATE.format(
            project_id=self._project_id, kind=self._kind,
        )

    def open(self) -> None:
        """Start a fresh console, discarding whatever the last attempt
        left. A retry is a new run and should not read as a continuation
        of the one that failed."""
        self._forget()
        self._announce(state=JobState.RUNNING)

    def write(self, line: str) -> None:
        """One line, kept and sent on."""
        text = (line or '').rstrip()
        if not text:
            return
        try:
            pipeline = self._require_redis().pipeline()
            pipeline.rpush(self._lines_key, text)
            pipeline.ltrim(self._lines_key, -MAX_LINES, -1)
            pipeline.expire(self._lines_key, self._ttl)
            pipeline.execute()
        except (RedisError, OSError, ValueError):
            logger.warning(
                'job log: could not keep a line for %s/%s',
                self._project_id, self._kind, exc_info=True,
            )
        self._announce(line=text)

    def finish(self, *, ok: bool, reason: str = '') -> None:
        state = JobState.DONE if ok else JobState.FAILED
        try:
            pipeline = self._require_redis().pipeline()
            pipeline.hset(self._state_key, mapping={
                'state': state, 'reason': reason,
            })
            pipeline.expire(self._state_key, self._ttl)
            pipeline.execute()
        except (RedisError, OSError, ValueError):
            logger.warning(
                'job log: could not close %s/%s',
                self._project_id, self._kind, exc_info=True,
            )
        self._announce(state=state, reason=reason)

    def snapshot(self) -> JobLogSnapshot:
        """What is on the console right now. For a tab that has just
        opened, or one that missed an event — the realtime layer has no
        replay, so this is where the truth is."""
        try:
            pipeline = self._require_redis().pipeline()
            pipeline.lrange(self._lines_key, 0, -1)
            pipeline.hgetall(self._state_key)
            lines, state = pipeline.execute()
        except (RedisError, OSError, ValueError):
            logger.warning(
                'job log: could not read %s/%s',
                self._project_id, self._kind, exc_info=True,
            )
            return JobLogSnapshot()
        return JobLogSnapshot(
            state=(state or {}).get('state', JobState.RUNNING),
            reason=(state or {}).get('reason', ''),
            lines=list(lines or []),
        )

    # ── internals ──────────────────────────────────────────────────

    @property
    def _lines_key(self) -> str:
        return f'{self.key}:lines'

    @property
    def _state_key(self) -> str:
        return f'{self.key}:state'

    def _forget(self) -> None:
        try:
            self._require_redis().delete(self._lines_key, self._state_key)
        except (RedisError, OSError, ValueError):
            logger.warning(
                'job log: could not clear %s/%s',
                self._project_id, self._kind, exc_info=True,
            )

    def _announce(self, **payload) -> None:
        """Tell whoever is watching.

        The event carries the line itself, which is the one place in
        this codebase that deliberately breaks the ids-only rule in
        `apps/realtime/events.py`. That rule exists so a dropped event
        costs staleness rather than a wrong cache — but there is no
        cache here and nothing to refetch, and re-reading five hundred
        lines to learn one is absurd. A dropped line costs a gap in a
        console nobody will read twice.

        Swallowed here as well as inside the publisher, because this
        is the class whose contract says a job never fails for want of
        somebody to tell — and a contract that depends on the
        collaborator behaving is not one.
        """
        try:
            self._publisher.announce(
                project_id=self._project_id, kind=self._kind, **payload,
            )
        except Exception:
            logger.warning(
                'job log: could not announce %s/%s',
                self._project_id, self._kind, exc_info=True,
            )

    def _require_redis(self) -> Redis:
        """Built on first use, from the same URL the review presence
        uses — the channels layer already requires Redis, so neither
        adds infrastructure.

        A URL that is not a Redis one at all (a test settings module,
        a misconfigured deploy) raises here rather than at import, and
        every caller treats that as the same thing as Redis being
        down: the console shows nothing and the job carries on. Showing
        nothing is the right failure; taking the build down with it is
        not.
        """
        if self._client is None:
            self._client = redis_client()
        return self._client
