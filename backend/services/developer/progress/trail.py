"""`WorkTrail` — what a piece of agent work has done so far, kept for
whoever looks next.

The steps go out over the socket as they happen, which serves whoever
was already watching. It does not serve the tab opened four minutes
in: a socket carries what happens next, and somebody arriving
mid-flight would watch a blank panel until the agent's next move.

So each line is also kept here, in a capped list per piece of work,
and the snapshot the surface fetches reads it. The two together mean
a panel is populated the moment it opens and live from then on.

Each entry carries a sequence number from a counter beside the list,
because a reader is merging two sources — the trail it fetched and the
steps arriving on the socket — and they overlap. Numbering makes the
overlap resolvable instead of a guess about arrival order.

Keyed by `kind` and `key` rather than by anything more specific: a
review is keyed by pull request, a run by its row, and neither should
have had to grow its own copy of this to say so.

Capped rather than complete. A panel shows recent activity, not an
audit log, and an unbounded list per job is an unbounded amount of
Redis for something nobody reads twice.

Best-effort throughout: Redis being unreachable costs the panel its
contents and must never be what stops the work it was describing.
"""

from __future__ import annotations

import json
import logging
from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Any

from django.conf import settings
from redis import Redis
from redis.exceptions import RedisError

__all__ = ['SAID', 'STEP', 'TrailStep', 'WorkTrail']

logger = logging.getLogger(__name__)

#: How many steps one job keeps. Enough to scroll back through the
#: last few minutes, short enough that a hundred jobs cost nothing
#: worth measuring.
MAX_STEPS = 40

#: More for a run, whose steps are archived as it ends and read back as
#: its history: a long run kept to its last forty loses how it began.
MAX_STEPS_BY_KIND = {'run': 200}

#: Longer than any job could honestly run, so a trail whose owner died
#: clears itself within a coffee break.
DEFAULT_TTL_SECONDS = 60 * 60 * 4

#: How much of one command's output is kept: the end, which is what
#: says how it went.
MAX_OUTPUT_CHARS = 64_000

#: `ValueError` belongs here with the network failures: the URL comes
#: from settings, and one Redis cannot speak — the in-memory broker
#: every test run uses, most often — raises on the way to the client
#: rather than on the wire. Either way the panel loses its contents,
#: and neither is worth failing a request over.
UNREACHABLE = (RedisError, OSError, ValueError)


#: Something the work did: a file read, a command run.
STEP = 'step'
#: Something the agent said, in its own words.
SAID = 'said'
#: Something the agent asked the developer, kept as the question's JSON for the card it is drawn as.
ASK = 'ask'
#: A plan the agent presented with `ExitPlanMode`, kept as the call's JSON (`plan`, markdown) for the card it is
#: approved or sent back from.
PLAN = 'plan'
#: The developer's answer to a question or a plan of the agent's, kept as JSON: the `question` (its call's id, the
#: `ask` or `plan` step's ref), and the `answers` and `annotations`, `approved`, a `note`, or `skipped`.
ANSWER = 'answer'
#: The reply started planning under `/plan`, or stopped (the plan approved, or the reply over), kept as `{"on": …}`.
PLANNING = 'planning'
#: A command the agent asked to run on the project's server, kept as its JSON for the card the developer allows it from.
PERMIT = 'permit'
#: A call to one of the workspace's connectors, kept as its JSON (which connector, its name and logo, the tool, what it
#: was about) for the line drawn with the service's logo.
CONNECTOR = 'connector'
#: A step of getting the work showing in Previews (a deploy, the servers' health, the site checked), kept as the tool
#: call's JSON with the tool named, for the card it is drawn as; what it answered is kept as its output.
PREVIEW = 'preview'
#: An artifact the agent wrote or changed, kept as the call's JSON (`tool`, `title`, `document_id`) for the card it is
#: drawn as; what it answered, naming a new one's id, is kept as its output. Stored as first spelled, 'artefact'.
ARTIFACT = 'artefact'
#: Work on a Studio app, drawn on the app's card: making it or opening its tab, kept as the call's JSON (`tool`, the
#: app's `id`, its `name`), what it answered kept as its output; or a step in the app's folder (`tool` "work", `id`,
#: and the `line` it reads as).
APP = 'app'
#: Findings the agent muted or wrote a fix ticket for, kept as the call's JSON (`tool`, `finding_ids`).
SECURITY = 'security'
#: A Flow ticket's intent or spec written, or the ticket moved to a stage, kept as the call's JSON (`tool`, `task_id`,
#: and the `part` written or the `status` moved to); what it answered, a refusal saying why, is kept as its output.
FLOW = 'flow'
#: The work tested: test cases written, the preview tried in a browser or a case marked, kept as the call's JSON
#: (`TestingCard`); what it answered is kept as its output.
TESTING = 'testing'
#: GitHub refused the developer's access: the card to reconnect it, kept as the call's JSON (`tool`).
GITHUB = 'github'
#: The agent's task list as it stood after a change, kept as `{"tasks": [{id, subject, active_form, status}]}`: the
#: checklist the chat keeps over its composer while the turn works.
TODO = 'todo'
#: What the developer might send next, as Claude Code predicted it after a reply: the message itself.
SUGGESTION = 'suggestion'


@dataclass(frozen=True, slots=True)
class TrailStep:
    """One thing the work did, and where it falls in the order."""

    seq: int
    line: str
    kind: str = STEP
    #: When it happened, ISO 8601. None on a step kept before steps were timed.
    at: str | None = None
    #: The tool call it was, which its output is kept under. Empty for a
    #: step that was not a tool call.
    ref: str = ''

    def as_dict(self) -> dict[str, Any]:
        return {'seq': self.seq, 'line': self.line, 'kind': self.kind, 'at': self.at, 'ref': self.ref}


class WorkTrail:
    LIST_TEMPLATE = 'work:trail:{kind}:{key}'
    SEQ_TEMPLATE = 'work:trail_seq:{kind}:{key}'
    OUTPUT_TEMPLATE = 'work:trail_output:{kind}:{key}'
    FILE_TEMPLATE = 'work:trail_file:{kind}:{key}'

    def __init__(
        self,
        kind: str,
        *,
        client: Redis | None = None,
        ttl_seconds: int = DEFAULT_TTL_SECONDS,
        max_steps: int | None = None,
    ) -> None:
        self._kind = str(kind)
        self._client = client
        self._ttl = ttl_seconds
        self._max = max_steps or MAX_STEPS_BY_KIND.get(self._kind, MAX_STEPS)

    def list_key(self, key: Any) -> str:
        return self.LIST_TEMPLATE.format(kind=self._kind, key=str(key))

    def seq_key(self, key: Any) -> str:
        return self.SEQ_TEMPLATE.format(kind=self._kind, key=str(key))

    def output_key(self, key: Any) -> str:
        return self.OUTPUT_TEMPLATE.format(kind=self._kind, key=str(key))

    def file_key(self, key: Any) -> str:
        return self.FILE_TEMPLATE.format(kind=self._kind, key=str(key))

    def push(self, key: Any, line: str, *, kind: str = STEP, at: str | None = None, ref: str = '') -> int:
        """Append one step and return its number, or 0 if it could not
        be kept.

        The number comes from a counter rather than the list's length:
        the list is trimmed, so its length stops counting the moment
        the cap is reached, and a reader merging on it would see the
        numbers stall and start colliding.
        """
        text = (line or '').strip()
        if not text:
            return 0
        try:
            pipeline = self._redis.pipeline()
            pipeline.incr(self.seq_key(key))
            pipeline.expire(self.seq_key(key), self._ttl)
            seq = int(pipeline.execute()[0] or 0)
            pipeline = self._redis.pipeline()
            pipeline.rpush(
                self.list_key(key), json.dumps({
                    'seq': seq, 'line': text, 'kind': kind,
                    'at': at or self.now(), 'ref': ref,
                }),
            )
            pipeline.ltrim(self.list_key(key), -self._max, -1)
            pipeline.expire(self.list_key(key), self._ttl)
            pipeline.execute()
        except UNREACHABLE:
            logger.warning(
                'trail: could not keep a step for %s/%s',
                self._kind, key, exc_info=True,
            )
            return 0
        return seq

    def for_key(self, key: Any) -> list[TrailStep]:
        """Every step still kept, oldest first. Empty when there are
        none and also when Redis is unreachable — a panel with nothing
        in it is the honest answer to both."""
        try:
            raw = self._redis.lrange(self.list_key(key), 0, -1)
        except UNREACHABLE:
            logger.warning(
                'trail: could not read %s/%s',
                self._kind, key, exc_info=True,
            )
            return []
        return self.steps(raw)

    def for_keys(self, keys: list) -> dict:
        """Every listed job's steps, in one round trip.

        A surface that draws a panel per job should not cost a round
        trip per panel to answer one request."""
        if not keys:
            return {}
        try:
            pipeline = self._redis.pipeline()
            for key in keys:
                pipeline.lrange(self.list_key(key), 0, -1)
            results = pipeline.execute()
        except UNREACHABLE:
            logger.warning(
                'trail: could not read the %s trails', self._kind,
                exc_info=True,
            )
            return {}
        return {key: self.steps(raw) for key, raw in zip(keys, results)}

    def add_output(self, key: Any, ref: str, text: str, *, whole: bool = False) -> str:
        """More of a step's output, or with `whole` all of it, in place of
        what was kept. Only the end is kept past `MAX_OUTPUT_CHARS`.
        Answers the output as kept now; '' when it could not be."""
        if not ref:
            return ''
        try:
            kept = ('' if whole else (self._redis.hget(self.output_key(key), ref) or '')) + text
            kept = kept[-MAX_OUTPUT_CHARS:]
            pipeline = self._redis.pipeline()
            pipeline.hset(self.output_key(key), ref, kept)
            pipeline.expire(self.output_key(key), self._ttl)
            pipeline.execute()
        except UNREACHABLE:
            logger.warning('trail: could not keep output for %s/%s', self._kind, key, exc_info=True)
            return ''
        return kept

    def keep_file(self, key: Any, ref: str, change: dict[str, Any]) -> None:
        """The file an edit step left, in the shape GitHub gives one."""
        if not ref:
            return
        try:
            pipeline = self._redis.pipeline()
            pipeline.hset(self.file_key(key), ref, json.dumps(change))
            pipeline.expire(self.file_key(key), self._ttl)
            pipeline.execute()
        except UNREACHABLE:
            logger.warning('trail: could not keep a file for %s/%s', self._kind, key, exc_info=True)

    def files(self, key: Any) -> dict[str, dict[str, Any]]:
        """Every edit step's file still kept, by the step's `ref`."""
        try:
            raw = self._redis.hgetall(self.file_key(key)) or {}
        except UNREACHABLE:
            logger.warning('trail: could not read the files of %s/%s', self._kind, key, exc_info=True)
            return {}
        files = {}
        for ref, value in raw.items():
            try:
                files[ref] = json.loads(value)
            except (TypeError, ValueError):
                continue
        return files

    def outputs(self, key: Any) -> dict[str, str]:
        """Every step's output still kept, by the step's `ref`."""
        try:
            return dict(self._redis.hgetall(self.output_key(key)) or {})
        except UNREACHABLE:
            logger.warning('trail: could not read the output of %s/%s', self._kind, key, exc_info=True)
            return {}

    def clear(self, key: Any) -> None:
        """Drop the trail, so the next job on the same subject opens on
        a blank panel rather than inheriting these lines."""
        try:
            self._redis.delete(self.list_key(key), self.seq_key(key), self.output_key(key), self.file_key(key))
        except UNREACHABLE:
            logger.warning(
                'trail: could not clear %s/%s',
                self._kind, key, exc_info=True,
            )

    # ── pure ───────────────────────────────────────────────────────

    @staticmethod
    def now() -> str:
        return datetime.now(timezone.utc).isoformat()

    @classmethod
    def steps(cls, raw: Any) -> list[TrailStep]:
        """A malformed entry is skipped rather than allowed to empty
        the panel."""
        out: list[TrailStep] = []
        for entry in raw or []:
            step = cls._decode(entry)
            if step is not None:
                out.append(step)
        return out

    @staticmethod
    def _decode(entry: Any) -> TrailStep | None:
        try:
            payload = json.loads(str(entry))
            line = str(payload.get('line') or '').strip()
            kind = str(payload.get('kind') or STEP)
            at = payload.get('at')
            return TrailStep(
                seq=int(payload.get('seq') or 0), line=line, kind=kind,
                at=str(at) if at else None, ref=str(payload.get('ref') or ''),
            ) if line else None
        except (TypeError, ValueError):
            return None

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
