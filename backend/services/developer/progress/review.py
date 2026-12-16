"""`ReviewProgress` — a read, step by step, as it happens.

The review's half of `WorkProgress`, which owns everything about how a
step is rendered, kept and broadcast. All that is left here is how a
review addresses its steps: by pull request, which is what the drawer
and the snapshot endpoint both have in hand.

A review and an implementation run produce the same kind of fact and
are watched on the same kind of panel, so they share the machinery and
differ in a `kind` string.
"""

from __future__ import annotations

import logging
from typing import Any

from services.developer.progress.reporter import WorkProgress
from services.developer.progress.trail import STEP, WorkTrail

__all__ = ['ReviewProgress', 'ReviewTrail']

logger = logging.getLogger(__name__)


def ReviewTrail(**kwargs: Any) -> WorkTrail:
    """The review's trail. A function rather than a subclass: there is
    nothing to add, and the only thing a caller needs is the `kind`
    filled in for them."""
    return WorkTrail(ReviewProgress.kind, **kwargs)


class ReviewProgress(WorkProgress):
    kind = 'review'

    def __init__(
        self,
        *,
        project_id: Any,
        pr_number: int,
        task_id: Any = None,
        trail: WorkTrail | None = None,
    ) -> None:
        super().__init__(
            key=int(pr_number),
            project_id=project_id,
            task_id=task_id,
            trail=trail,
        )

    def announce_step(self, line: str, seq: int, kind: str = STEP, at: str | None = None, ref: str = '') -> None:
        from apps.realtime_v2 import RealtimeBus

        RealtimeBus.code_review_step.publish(
            self._project_id, 'step',
            pr_number=self._key, task_id=self._task_id, line=line, seq=seq, kind=kind, at=at,
        )
