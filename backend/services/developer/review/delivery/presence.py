"""`ReviewPresence` — what is being reviewed, and what is waiting to be.

A Redis hash per project, so a freshly-opened tab can ask "what is Lars
doing on my project?" without polling the broker or scraping logs. The
worker claims an entry when a pass is queued, promotes it when the pass
actually starts, and releases it in a `finally`, so a crash still
clears it.

Three states, and the difference between them is the whole point. A
pull request can be *waiting* — there is a single checkout per project
and one pass at a time in it, so a second review is real work that has
not started yet, and telling the apprentice "queued" is the difference
between a button that appears to have done nothing and one that did. It
can be *reading*. And it can be *cancelled*, which is a request rather
than a fact: the pass reads this mark at its own decision points and
bows out, because there is no safe way to kill it from outside — see
`request_cancel`.

Each entry also carries **when it entered its current state**, so a
reader can be told "reading for 3 minutes" rather than left to guess
whether anything is happening at all.

A hash rather than a set: `HSETNX` claims a pull request and reports
whether it was already claimed, which is the gate and the state in one
call. Keyed separately from the old set — the same name holding a
different type would fail every call after a deploy.

The value is JSON rather than a bare state string. A bare string is
still read correctly, so a deploy that lands while a review is running
does not lose the entry it cannot parse.

Redis rather than memory because the worker and the web process are
different processes: a dict on either side is invisible to the other,
and a restart wipes it. The channels layer already requires Redis, so
this adds no infrastructure.

Best-effort throughout. Redis being unreachable degrades the banner to
showing nothing, which is the right failure — it must never be what
stops a review.
"""

from __future__ import annotations

import json
import logging
import time
from dataclasses import dataclass
from typing import Any

from django.conf import settings
from redis import Redis
from redis.exceptions import RedisError

__all__ = ['ReviewPresence', 'ReviewState']

logger = logging.getLogger(__name__)

#: Longer than any pass could reasonably take, short enough that an
#: entry orphaned by a killed worker clears within a coffee break.
DEFAULT_TTL_SECONDS = 60 * 60 * 4


@dataclass(frozen=True, slots=True)
class ReviewState:
    """What one claimed pull request is doing, and since when.

    `since` is a unix timestamp rather than a duration: the reader
    counts, so a snapshot fetched twice does not disagree with itself
    about how long something has been running.
    """

    state: str
    since: float = 0.0


class ReviewPresence:
    KEY_TEMPLATE = 'pr_review:state:{project_id}'

    #: Waiting for the project's checkout, which another pass holds.
    QUEUED = 'queued'
    #: Reading the change right now.
    REVIEWING = 'reviewing'
    #: Somebody asked for this to stop. A request, not a fact — the
    #: pass itself acts on it.
    CANCELLED = 'cancelled'

    def __init__(
        self,
        *,
        client: Redis | None = None,
        ttl_seconds: int = DEFAULT_TTL_SECONDS,
    ) -> None:
        self._client = client
        self._ttl = ttl_seconds

    @classmethod
    def key_for(cls, project_id: Any) -> str:
        return cls.KEY_TEMPLATE.format(project_id=str(project_id))

    def claim(
        self, project_id: Any, pr_number: int, *, state: str = QUEUED,
    ) -> bool:
        """Take this pull request, and say whether it was free.

        `HSETNX` answers both at once, so the hash that draws the
        banner is also what stops a board transition and a
        "re-request review" click from both starting a pass.

        True when Redis is unreachable: the guard is a courtesy and
        the checkout lock is the real defence, so a store that blinks
        must not stop reviews.
        """
        try:
            pipeline = self._redis.pipeline()
            pipeline.hsetnx(
                self.key_for(project_id),
                str(int(pr_number)),
                self._encode(ReviewState(state=state, since=time.time())),
            )
            pipeline.expire(self.key_for(project_id), self._ttl)
            claimed, _ = pipeline.execute()
        except (RedisError, OSError):
            logger.warning(
                'presence: could not claim %s PR #%s',
                project_id, pr_number, exc_info=True,
            )
            return True
        if not claimed:
            logger.info(
                'presence: PR #%s on %s is already claimed',
                pr_number, project_id,
            )
        return bool(claimed)

    def mark(self, project_id: Any, pr_number: int, state: str) -> None:
        """Move a claim we already hold to another state — queued to
        reviewing, when the checkout finally comes free.

        The clock restarts: "reading for 20 seconds" is the useful
        number, not "claimed 9 minutes ago", when the 9 minutes were
        spent waiting for somebody else's pass to finish.
        """
        try:
            self._redis.hset(
                self.key_for(project_id),
                str(int(pr_number)),
                self._encode(ReviewState(state=state, since=time.time())),
            )
        except (RedisError, OSError):
            logger.warning(
                'presence: could not mark %s PR #%s as %s',
                project_id, pr_number, state, exc_info=True,
            )

    def request_cancel(self, project_id: Any, pr_number: int) -> bool:
        """Ask the pass on this pull request to stop, and say whether
        there was one to ask.

        A request rather than a kill. Terminating the worker would skip
        every `finally` it is holding: the checkout lock would sit for
        up to forty minutes blocking every other job on the project,
        this entry would sit for four hours with nothing left to clear
        it, and the agent run would carry on orphaned and unbilled. So
        the mark is left here and the pass reads it — before it starts,
        and again before it publishes. What cancelling guarantees is
        that nothing reaches the pull request.
        """
        key, field = self.key_for(project_id), str(int(pr_number))
        try:
            if not self._redis.hexists(key, field):
                return False
            self.mark(project_id, pr_number, self.CANCELLED)
        except (RedisError, OSError):
            logger.warning(
                'presence: could not cancel %s PR #%s',
                project_id, pr_number, exc_info=True,
            )
            return False
        return True

    def is_cancelled(self, project_id: Any, pr_number: int) -> bool:
        """Whether a cancel was asked for. False when Redis is
        unreachable: a store that blinks must not stop a review that
        nobody asked to stop."""
        try:
            raw = self._redis.hget(
                self.key_for(project_id), str(int(pr_number)),
            )
        except (RedisError, OSError):
            logger.warning(
                'presence: could not read the cancel mark on %s PR #%s',
                project_id, pr_number, exc_info=True,
            )
            return False
        return self._decode(raw).state == self.CANCELLED

    def release(self, project_id: Any, pr_number: int) -> None:
        """Idempotent — clearing an entry that is not there is the
        right answer for a redelivered event."""
        try:
            self._redis.hdel(
                self.key_for(project_id), str(int(pr_number)),
            )
        except (RedisError, OSError):
            logger.warning(
                'presence: could not clear %s PR #%s',
                project_id, pr_number, exc_info=True,
            )

    def for_project(self, project_id: Any) -> dict[int, ReviewState]:
        """What each claimed pull request is doing, by number. Empty
        when nothing is claimed and also when Redis is unreachable —
        the banner stays hidden either way, which is the safe
        default."""
        try:
            claimed = self._redis.hgetall(self.key_for(project_id))
        except (RedisError, OSError):
            logger.warning(
                'presence: could not read %s', project_id, exc_info=True,
            )
            return {}
        return self.states(claimed)

    # ── pure ───────────────────────────────────────────────────────

    @classmethod
    def states(cls, claimed: Any) -> dict[int, ReviewState]:
        """Ascending by pull request, so the banner renders the same
        way twice. A malformed entry must not poison the snapshot."""
        out: dict[int, ReviewState] = {}
        for raw, value in (claimed or {}).items():
            try:
                out[int(raw)] = cls._decode(value)
            except (TypeError, ValueError):
                continue
        return dict(sorted(out.items()))

    @classmethod
    def _encode(cls, state: ReviewState) -> str:
        return json.dumps({'state': state.state, 'since': state.since})

    @classmethod
    def _decode(cls, raw: Any) -> ReviewState:
        """A bare string is an entry written before the value carried a
        clock. Read it rather than drop it: a deploy mid-review must
        not leave a banner nobody can take down."""
        text = str(raw or '').strip()
        if not text:
            return ReviewState(state=cls.QUEUED)
        if not text.startswith('{'):
            return ReviewState(state=cls._known(text))
        try:
            payload = json.loads(text)
        except ValueError:
            return ReviewState(state=cls.QUEUED)
        return ReviewState(
            state=cls._known(payload.get('state')),
            since=float(payload.get('since') or 0.0),
        )

    @classmethod
    def _known(cls, state: Any) -> str:
        """An unrecognised state reads as queued rather than as
        itself. The entry is still kept — something has to be able to
        take the banner down — but a stray value must not reach a
        reader as though it meant something."""
        text = str(state or '').strip()
        if text in (cls.QUEUED, cls.REVIEWING, cls.CANCELLED):
            return text
        return cls.QUEUED

    # ── internals ──────────────────────────────────────────────────

    @property
    def _redis(self) -> Redis:
        """Built on first use. A plain client rather than Celery's own,
        which is tuned for the broker protocol — this wants straight
        set operations."""
        if self._client is None:
            url = (
                getattr(settings, 'PR_REVIEW_REDIS_URL', None)
                or settings.CELERY_BROKER_URL
            )
            self._client = Redis.from_url(url, decode_responses=True)
        return self._client
