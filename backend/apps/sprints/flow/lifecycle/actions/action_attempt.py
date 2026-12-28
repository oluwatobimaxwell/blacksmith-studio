"""`ActionAttempt` — one call into a stage action, and what its run says when the call fails: an `ActionRefused`'s own
sentence, or for any other error that it stopped on our side, with the error in the log. The runner and the finish
after an agent's turn both call through it."""

from __future__ import annotations

import logging
from collections.abc import Callable
from typing import TypeVar

from apps.sprints.flow.lifecycle.actions.action_refused import ActionRefused
from apps.sprints.flow.lifecycle.actions.flow_action_record import FlowActionRecord
from apps.sprints.models import FlowActionRun

logger = logging.getLogger(__name__)

T = TypeVar('T')


class ActionAttempt:
    @staticmethod
    def call(run: FlowActionRun, does: Callable[[], T]) -> tuple[T | None, str]:
        """What `does` returned and '', or None and the run's failure message."""
        try:
            return does(), ''
        except ActionRefused as refused:
            logger.info('Flow %s: %s refused: %s', run.task.code, run.action, refused.message)
            return None, refused.message
        except Exception:
            logger.exception('Flow %s: %s failed.', run.task.code, run.action)
            return None, FlowActionRecord.BROKE
