"""`ReleaseTicket` — on an automatic Deploy, the releaser merges the ticket's pull request in place of its owner
(`ReleaserBrief`), by the merge button's own rules, and the ticket moves to Done. What stands in the way it decides
about: it sends the ticket back to Build with what to fix, or hands it to its owner."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.moves.flow_step import FlowStep
from apps.sprints.flow.lifecycle.stages.common.actions.stage_agent_action import StageAgentAction
from apps.sprints.flow.lifecycle.stages.on_deploy.releaser_brief import ReleaserBrief
from apps.sprints.models import TaskStatus
from apps.sprints.models.enums.flow_role import FlowRole


class ReleaseTicket(StageAgentAction):
    summary = 'Merge the pull request.'
    stage = TaskStatus.DEPLOY
    who = FlowRole.RELEASER

    def agent_slug(self) -> str:
        from apps.ai.team_duties import TeamDuties

        return TeamDuties.releaser_slug()

    def brief(self, step: FlowStep, *, round_: int) -> str:
        return ReleaserBrief(step.task, round_=round_, most=self.MOST_ROUNDS).text()

    def moved_on(self, step: FlowStep) -> str:
        if step.task.status == TaskStatus.DONE:
            return 'The releaser merged the pull request.'
        return super().moved_on(step)

    def unfinished(self, step: FlowStep) -> str:
        return 'The releaser stopped without merging, sending the ticket back, or handing it back.'
