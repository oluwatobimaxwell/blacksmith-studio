"""`BaseAction` — one thing Flow does as a ticket enters or leaves a stage, once the move is saved. A stage class
lists its actions in order. Until an action overrides `run`, it only says in the log that it is not built yet."""

from __future__ import annotations

import logging
from typing import ClassVar

from apps.sprints.flow.lifecycle.moves.flow_step import FlowStep
from apps.sprints.models import ProjectSession

logger = logging.getLogger(__name__)


class BaseAction:
    #: A `FlowActionKind`, and one line saying what the action does, for the log.
    kind: ClassVar[str]
    summary: ClassVar[str]
    #: False while `run` is the placeholder below: its runs are recorded as not built.
    built: ClassVar[bool] = False

    def applies(self, step: FlowStep) -> bool:
        """Whether this step calls for the action. Most run on every one."""
        return True

    def run(self, step: FlowStep) -> ProjectSession | None:
        """Does the action. An agent action returns the chat it started or works in, which its run links to; the
        chat streams the agent's own work."""
        logger.info('Flow %s: %s is not built yet.', step.task.code, type(self).__name__)
        return None
