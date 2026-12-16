"""`Gate` — what the two transition gates share.

Refusing is the whole of it, and refusing is two things that have to
happen together: Lars says on the task why he will not let this
through, and the transition raises. A message with no comment vanishes
with the toast; a comment with no raise lets the task move anyway.

They lived in one file before and each had its own copy of this. The
copies were identical apart from the log prefix and which error came
out, which is exactly the shape that drifts once the files are apart.
"""

from __future__ import annotations

import logging
from typing import ClassVar

from django.db import transaction

from apps.ai.team_duties import TeamDuties
from apps.comments.agent_comments import AgentComments
from apps.sprints.models import Task

__all__ = ['Gate']

logger = logging.getLogger('apps.github.code_review.gates')


class Gate:
    #: Names this gate in the log.
    NAME: ClassVar[str] = 'gate'

    def refuse(self, task: Task, *, body: str, reason: str) -> None:
        """Say why on the task, then raise.

        One method, so a failure writing the comment cannot leave the
        transition allowed.
        """
        with transaction.atomic():
            AgentComments.post_on(task, agent_slug=TeamDuties.reviewer_slug(), body=body)
        logger.info(
            '%s: refused task=%s (%s)', self.NAME, task.id, reason,
        )
        raise self._error(body=body, reason=reason)

    def _error(self, *, body: str, reason: str) -> Exception:
        """The refusal this gate raises. Both are
        `TaskMutationError` subclasses, which the view layer already
        maps to a 400, but they carry different things — one a machine
        reason the frontend dispatches on, one just the message."""
        raise NotImplementedError
