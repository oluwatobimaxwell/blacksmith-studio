"""`SprintPlanner` — one pass over a checkout that comes back with a
sprint.

One pass, not two. What it replaces drafted titles in one call and
then wrote each ticket in a call of its own, so every brief was
written by something that had seen one title and none of its
neighbours — which is why the tickets could not be sequenced, could
not avoid overlapping, and could not say that one depended on
another. Writing them together is the whole of the difference.

Reads, and returns. The checkout is mounted read-only where this runs;
the plan comes back as a validated shape and whoever asked for it
decides what to write.
"""

from __future__ import annotations

import logging
from pathlib import Path
from typing import Callable

from services.developer.claude_code.client import ClaudeCode
from services.developer.spend import Spend
from services.developer.planning.config import PlanConfig
from services.developer.planning.outcome import PlanPass
from services.developer.planning.plan import SprintPlan
from services.developer.planning.prompts import Anchor, ExistingTicket, PlanPrompt
from services.developer.planning.team import Team

Phase = Callable[[str], None]

__all__ = ['SprintPlanner']

logger = logging.getLogger(__name__)

UNREADABLE = 'The plan came back in a shape we could not read.'


class SprintPlanner:
    def __init__(
        self,
        *,
        cwd: Path,
        ticket_rules: str,
        spend: Spend | None = None,
        config: PlanConfig | None = None,
        agent: ClaudeCode | None = None,
        on_phase: Phase | None = None,
    ) -> None:
        self._cwd = cwd
        #: The shared quality bar and ticket template, rendered by the
        #: caller. Passed rather than imported: three paths write
        #: tickets and they share one source, which lives in an app.
        self._ticket_rules = ticket_rules
        self._config = config or PlanConfig()
        self._agent = agent or ClaudeCode()
        self._spend = spend or Spend()
        #: Told `reading` when the run starts and `writing` when the
        #: agent stops calling tools. This package owns no transport;
        #: the app decides who hears.
        self._on_phase = on_phase or (lambda _phase: None)

    def run(
        self,
        *,
        anchor: Anchor,
        team: Team | None = None,
        existing: tuple[ExistingTicket, ...] = (),
    ) -> PlanPass:
        """Plan the sprint this anchor describes, for this team.

        The anchor decides what the sprint is aimed at and whether a
        brief arrives or is written; the team decides what a good
        sprint even looks like — work on a professional project,
        something to grow from on an apprenticeship — and who takes
        each ticket. Nothing below branches on either.
        """
        self._on_phase('reading')
        answer = self._agent.ask_json(
            cwd=self._cwd,
            prompt=PlanPrompt(
                anchor=anchor,
                team=team,
                existing=existing,
                ticket_rules=self._ticket_rules,
                config=self._config,
            ).build(),
            schema=SprintPlan.schema_for(
                min_tasks=self._config.min_tasks,
                max_tasks=self._config.max_tasks,
                writes_brief=anchor.writes_brief,
            ),
            **self._spend.kwargs,
        )
        # `ask_json` is collected, not streamed, so the writing phase
        # cannot be announced when it starts — only that it ended. Said
        # here rather than not at all: it is the point after which a
        # reader knows the tickets are next.
        self._on_phase('writing')
        if answer is None:
            logger.warning('planning: no plan returned for %s', self._cwd)
            return PlanPass.refused()
        return self._validated(answer, wanted_brief=anchor.writes_brief)

    def _validated(self, answer: object, *, wanted_brief: bool) -> PlanPass:
        """The two things the schema could not say.

        That the shape parses is the CLI's job. What is left is whether
        a plan asked to write a brief actually wrote one — a sprint
        proposed with no brief leaves its tickets laddering up to
        nothing — and whether the words inside it are ours.
        """
        try:
            plan = SprintPlan.model_validate(answer)
        except Exception:
            logger.exception('planning: unreadable plan for %s', self._cwd)
            return PlanPass.refused(UNREADABLE)

        if wanted_brief and not plan.writes_brief:
            logger.warning(
                'planning: no brief written for %s, and none existed',
                self._cwd,
            )
            return PlanPass.refused(
                'The plan came back without the brief its tickets are '
                'meant to ladder up to.',
            )
        if not wanted_brief and plan.writes_brief:
            # The schema drops both fields, but a model that writes
            # them anyway is a sprint-brief overwrite waiting to land.
            plan = plan.model_copy(update={'goal': '', 'brief': ''})
        if len(plan.tasks) > self._config.max_tasks:
            logger.warning(
                'planning: asked for at most %d tickets, got %d for %s',
                self._config.max_tasks, len(plan.tasks), self._cwd,
            )
            return PlanPass.refused(
                'The plan came back with more tickets than were asked for.',
            )

        logger.info(
            'planning: %d tasks for %s, from %d files',
            len(plan.tasks), self._cwd, len(plan.evidence),
        )
        return PlanPass.planned(plan)
