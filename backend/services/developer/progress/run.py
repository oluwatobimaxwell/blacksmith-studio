"""`RunProgress` — an implementation run, step by step, as it happens.

The run's half of `WorkProgress`, which owns how a step is rendered,
kept and broadcast. All that is left here is how a run addresses its
steps: by the run's own row, which is what the studio has in hand and
what a second attempt at the same ticket does not share.

Keyed by the run rather than by the ticket on purpose. A ticket can be
run several times, and a panel opened on the second attempt must not
be showing the first one's lines — the row is the only identifier that
changes when the work starts over.

The ticket's thread already shows one line at a time, rewritten as the
work moves. That is the narrative; this is the trail behind it, and a
reader watching a run wants both: the sentence saying what is
happening, and the list saying what has happened.
"""

from __future__ import annotations

import logging
from typing import Any

from utils.typing_buffer import TypingBuffer

from services.developer.progress.reporter import WorkProgress
from services.developer.progress.trail import ASK, PLAN, SAID, STEP, WorkTrail

__all__ = ['RunProgress', 'RunTrail']

logger = logging.getLogger(__name__)


def RunTrail(**kwargs: Any) -> WorkTrail:
    """A run's trail, with the `kind` filled in for the caller."""
    return WorkTrail(RunProgress.kind, **kwargs)


class RunProgress(WorkProgress):
    """Beside the steps, what the agent says: each finished paragraph is
    kept on the trail, and the one being written is sent as it grows."""

    kind = 'run'

    def __init__(self, **kwargs: Any) -> None:
        super().__init__(**kwargs)
        self._typing = TypingBuffer(self.announce_typing)

    def step(self, event: dict[str, Any]) -> None:
        kind = event.get('kind')
        if kind == 'text_delta':
            self._typing.add(event.get('text') or '')
            return
        if kind == 'text':
            self._typing.reset()
            self._say(event.get('text') or '', SAID)
            return
        super().step(event)

    def announce_step(self, line: str, seq: int, kind: str = STEP, at: str | None = None, ref: str = '') -> None:
        self.announce_run_step(self._key, line, seq, kind, at, ref)
        if kind in (ASK, PLAN):
            self._tell_developer(line, is_plan=kind == PLAN, ref=ref)

    def _tell_developer(self, line: str, *, is_plan: bool, ref: str) -> None:
        """The reply waits on its developer: they hear, in the bell and the browser."""
        from apps.sprints.models import TaskRun
        from apps.sprints.services.chats.studio_notices import StudioNotices

        run = TaskRun.objects.select_related('session').filter(pk=self._key).first()
        if run is not None:
            StudioNotices().asking(run, line, is_plan=is_plan, ref=ref)

    def announce_output(self, ref: str, text: str, *, whole: bool) -> None:
        self.announce_run_output(self._key, ref, text, whole=whole)

    def announce_file(self, ref: str, change: dict[str, Any]) -> None:
        self.announce_run_file(self._key, ref, change)

    def announce_typing(self, text: str) -> None:
        """The paragraph so far, or '' once it is finished. Best-effort,
        and never kept: the finished one arrives as a step."""
        from apps.realtime_v2 import RealtimeBus

        try:
            RealtimeBus.task_typing.publish_to_owner(
                self._project_id, self._owner_id, 'typing',
                run_id=str(self._key), **self._owner_ids(), text=text,
            )
        except Exception:
            logger.warning('progress: could not send typing for run %s', self._key, exc_info=True)

    @classmethod
    def for_run(cls, run: Any) -> 'RunProgress':
        """Built from the row, because everything it needs is on it
        and a caller assembling three ids by hand is three chances to
        key a panel to the wrong thing."""
        from apps.sprints.services.chats.chat_privacy import ChatPrivacy
        from apps.sprints.utils.subject_ids import project_id_of

        return cls(
            key=run.pk,
            project_id=project_id_of(run),
            task_id=run.task_id,
            session_id=run.session_id,
            owner_id=ChatPrivacy.owner_of(run),
        )
