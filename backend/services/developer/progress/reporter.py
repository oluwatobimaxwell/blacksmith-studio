"""`WorkProgress` — a piece of agent work, step by step, as it happens.

Slow work is minutes of silence between "started" and "finished". For
the whole of it a reader is looking at something that claims work is
happening and can offer nothing in support of the claim: a job stuck
behind a wedged container looks exactly like one three files into a
careful read.

This is what fills the gap. Every step the agent takes becomes one
plain sentence, kept in the trail and put on the socket, so a panel is
both populated when it opens and live while it is open.

Two kinds of line arrive here. `note` takes a sentence somebody
already wrote — the container coming up, the tree being cloned — and
`step` takes a raw sidecar event and renders it. They are the same
kind of fact to a reader, so they land on the same list.

Consecutive repeats are dropped. An agent reading one long file emits
the same summary several times over, and a panel that says "reading
`serializers.py`" four times running reads as a stutter rather than
as progress.

Best-effort in both directions: a step that cannot be kept or cannot
be sent must never become the job's exception. That matters more here
than anywhere else, because this callable is handed to the agent loop
— a throw from it would take down the work it was describing.

Subclassed rather than configured. Each flow addresses its steps
differently — a review by pull request, a run by its row — and a
`kind` string plus a key is the whole of the difference.
"""

from __future__ import annotations

import json
import logging
from typing import Any, Iterable, Iterator

from services.developer.progress.stream_end import StreamEnd
from services.developer.progress.app_work_steps import AppWorkSteps
from services.developer.progress.connector_step import ConnectorStep
from services.developer.progress.trail import (
    ANSWER,
    APP,
    ARTIFACT,
    ASK,
    CONNECTOR,
    FLOW,
    GITHUB,
    PERMIT,
    PLAN,
    PLANNING,
    PREVIEW,
    SECURITY,
    STEP,
    SUGGESTION,
    TESTING,
    TODO,
    WorkTrail,
)

__all__ = ['WorkProgress']

#: A tool call drawn as a card, by the key its event carries it under: kept whole, as the trail's kind of step.
CARDS = {
    'ask': ASK, 'plan': PLAN, 'permit': PERMIT, 'preview': PREVIEW, 'artefact': ARTIFACT, 'security': SECURITY, 'app': APP,
    'flow': FLOW, 'github': GITHUB, 'testing': TESTING, 'todo': TODO,
}

#: The runner's event for a question of the agent's, settled.
ANSWERED = 'answered'

#: A running command's output so far, and a finished one's result.
OUTPUT_EVENTS = ('tool_output', 'tool_result')

#: A file an edit left, read back from the sandbox. `FileEdits` makes it.
FILE_CHANGE = 'file_change'

#: How much of a running command's output each message carries: its end,
#: which is what somebody watching it is reading. All of it is a read away.
LIVE_OUTPUT_CHARS = 16_000

logger = logging.getLogger(__name__)


class WorkProgress:
    #: How this flow's steps are addressed. Subclasses set it.
    kind: str = 'work'

    def __init__(
        self,
        *,
        key: Any,
        project_id: Any,
        task_id: Any = None,
        session_id: Any = None,
        owner_id: Any = None,
        trail: WorkTrail | None = None,
    ) -> None:
        # Kept as given. The trail stringifies when it builds its own
        # keys, and doing it twice would have a caller's `11` and its
        # `'11'` land in the same place by luck rather than by design.
        self._key = key
        self._project_id = str(project_id)
        self._task_id = str(task_id) if task_id else None
        #: A project session's, for a run about no ticket: its events carry it, so the session's panel picks them out.
        self._session_id = str(session_id) if session_id else None
        #: Whose chat the run's steps, output and typing belong to: they are sent to that person alone.
        self._owner_id = owner_id
        self._trail = trail or WorkTrail(self.kind)
        self._last: tuple[str, str] = ('', '')
        self._apps = AppWorkSteps()
        #: Commands whose whole output has arrived. A command's output is
        #: followed from a file polled twice a second, so pieces of it can
        #: land after the result that already holds all of it.
        self._finished: set[str] = set()

    def _owner_ids(self) -> dict[str, Any]:
        """What the run's live events say it is about: its ticket, and its project session when it has one."""
        return {'task_id': self._task_id, **({'session_id': self._session_id} if self._session_id else {})}

    @staticmethod
    def answer_of(event: dict[str, Any]) -> dict[str, Any]:
        """The `answered` event as its trail step keeps it, the call named by its id. The runner shapes the rest (a
        question's answers, a plan's approval or note, or that it was skipped)."""
        return {'question': str(event.get('id') or ''), **{key: value for key, value in event.items() if key not in ('kind', 'id')}}

    def note(self, line: str) -> None:
        """A sentence somebody already wrote, for the parts of a job
        that are not the agent — the container starting, the tree
        being cloned, the branch being cut."""
        self._say(line)

    def step(self, event: dict[str, Any]) -> None:
        """One sidecar event, rendered.

        Handed straight to the agent loop, so it takes whatever shape
        of dictionary arrives and says nothing about the ones it has
        no sentence for.
        """
        try:
            kind = event.get('kind')
            if kind in OUTPUT_EVENTS:
                self._output(event)
                return
            if kind == FILE_CHANGE:
                if event.get('id') and isinstance(event.get('change'), dict):
                    self.keep_file(str(event['id']), event['change'])
                return
            if kind == ANSWERED:
                self._say(json.dumps(self.answer_of(event)), ANSWER)
                return
            if kind == PLANNING:
                self._say(json.dumps({'on': bool(event.get('on'))}), PLANNING)
                return
            if kind == SUGGESTION:
                self._say(str(event.get('text') or ''), SUGGESTION)
                return
            ref = str(event.get('id') or '') if kind == 'tool' else ''
            card = next((key for key in CARDS if kind == 'tool' and isinstance(event.get(key), dict)), None)
            if card:
                self._say(json.dumps(event[card]), CARDS[card], ref=ref)
                return
            connector = ConnectorStep.of(event)
            if connector:
                self._say(json.dumps(connector), CONNECTOR, ref=ref)
                return
            line = self.describe(event)
            app = self._apps.of(event, line)
            if app:
                self._say(json.dumps(app), APP, ref=ref)
                return
            self._say(line, ref=ref)
        except Exception:
            logger.warning(
                'progress: could not describe a step on %s/%s',
                self.kind, self._key, exc_info=True,
            )

    def watching(
        self, events: Iterable[dict[str, Any]],
    ) -> Iterator[dict[str, Any]]:
        """The same stream, recorded on its way past.

        For a caller that is already handing its events to something
        else — a thread message, usually — and wants them here too
        without either consumer knowing about the other.
        """
        with StreamEnd.held(events):
            for event in events:
                self.step(event)
                yield event

    def clear(self) -> None:
        """Drop the trail, so the next job on this subject opens on a
        blank panel rather than inheriting these lines."""
        self._trail.clear(self._key)

    # ── pure ───────────────────────────────────────────────────────

    @staticmethod
    def describe(event: dict[str, Any]) -> str:
        """A step as one sentence, or '' for one not worth a line.

        `ProgressLine` reads tool calls and ignores the rest, which is
        what an agent's own stream produces. A `log` event is a
        producer that wrote its own sentence — the convention the
        implementation stream uses for the phases around its agent —
        and is shown as written rather than dropped.
        """
        from apps.ai.services.progress_line import ProgressLine

        if event.get('kind') == 'log':
            return (event.get('line') or '').strip()
        return ProgressLine.describe(event)

    # ── internals ──────────────────────────────────────────────────

    def _say(self, line: str, kind: str = STEP, *, ref: str = '') -> None:
        """A step with a `ref` is a tool call of its own, and is kept even
        when it reads like the one before: running the same command twice
        is two runs, each with its own output."""
        text = (line or '').strip()
        if not text or (text, ref) == self._last:
            return
        self._last = (text, ref)
        at = WorkTrail.now()
        seq = self._trail.push(self._key, text, kind=kind, at=at, ref=ref)
        self._publish(text, seq, kind, at, ref)

    def _output(self, event: dict[str, Any]) -> None:
        """A command's output: a piece of it while it runs, all of it once
        it has finished, which replaces the pieces."""
        whole = event.get('kind') == 'tool_result'
        ref = str(event.get('id') or '')
        text = event.get('output' if whole else 'text') or ''
        if not ref or not text or (not whole and ref in self._finished):
            return
        if whole:
            self._finished.add(ref)
        self.keep_output(ref, text, whole=whole)

    def keep_output(self, ref: str, text: str, *, whole: bool) -> None:
        """Kept beside the step it belongs to, and sent to whoever has it open."""
        kept = self._trail.add_output(self._key, ref, text, whole=whole)
        try:
            self.announce_output(ref, kept or text, whole=whole)
        except Exception:
            logger.warning('progress: could not announce output on %s/%s', self.kind, self._key, exc_info=True)

    def keep_file(self, ref: str, change: dict[str, Any]) -> None:
        """Kept beside the edit step it belongs to, and sent to whoever has it open."""
        self._trail.keep_file(self._key, ref, change)
        try:
            self.announce_file(ref, change)
        except Exception:
            logger.warning('progress: could not announce a file on %s/%s', self.kind, self._key, exc_info=True)

    def _publish(self, line: str, seq: int, kind: str = STEP, at: str | None = None, ref: str = '') -> None:
        try:
            self.announce_step(line, seq, kind, at, ref)
        except Exception:
            logger.warning(
                'progress: could not announce a step on %s/%s',
                self.kind, self._key, exc_info=True,
            )

    def announce_run_step(
        self, run_id: Any, line: str, seq: int, kind: str = STEP, at: str | None = None, ref: str = '',
    ) -> None:
        """Send the step on the v2 socket, under the work flow's run."""
        from apps.realtime_v2 import RealtimeBus

        RealtimeBus.task_work.publish_to_owner(
            self._project_id, self._owner_id, 'step',
            run_id=str(run_id), **self._owner_ids(), line=line, seq=seq, kind=kind, at=at, ref=ref,
        )

    def announce_run_output(self, run_id: Any, ref: str, kept: str, *, whole: bool) -> None:
        """Send a command's output on the v2 socket, under the work flow's
        run: its end as it stands now, so the newest message is all a reader
        needs, as with what an agent is typing. `whole` once it finished."""
        from apps.realtime_v2 import RealtimeBus

        RealtimeBus.task_output.publish_to_owner(
            self._project_id, self._owner_id, 'output',
            run_id=str(run_id), **self._owner_ids(), ref=ref, text=kept[-LIVE_OUTPUT_CHARS:], whole=whole,
        )

    def announce_run_file(self, run_id: Any, ref: str, change: dict[str, Any]) -> None:
        """Send the file an edit left on the v2 socket, under the work flow's run."""
        from apps.realtime_v2 import RealtimeBus

        RealtimeBus.task_output.publish_to_owner(
            self._project_id, self._owner_id, 'file', run_id=str(run_id), **self._owner_ids(), ref=ref, change=change,
        )

    def announce_output(self, ref: str, text: str, *, whole: bool) -> None:
        """Send a command's output to whoever is watching. Nobody, unless a
        flow has somewhere to show it."""

    def announce_file(self, ref: str, change: dict[str, Any]) -> None:
        """Send the file an edit left to whoever is watching. Nobody, unless
        a flow has somewhere to show it."""

    def announce_step(self, line: str, seq: int, kind: str = STEP, at: str | None = None, ref: str = '') -> None:
        """Send the step to whoever is watching this kind of work."""
        raise NotImplementedError
