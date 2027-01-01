"""`RunTestAgent` — on an automatic Test, the tester runs the ticket's test cases on its preview in place of its owner
(`TesterBrief`). Every case passing is its whole part: the ticket entered Test with its review and CI passed, and moves on by itself."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.moves.flow_step import FlowStep
from apps.sprints.flow.lifecycle.stages.common.actions.stage_agent_action import StageAgentAction
from apps.sprints.flow.lifecycle.stages.on_test.tester_brief import TesterBrief
from apps.sprints.models import TaskStatus
from apps.sprints.models.enums.flow_role import FlowRole


class RunTestAgent(StageAgentAction):
    summary = "Run the ticket's test cases on its preview."
    stage = TaskStatus.TEST
    who = FlowRole.TESTER

    def agent_slug(self) -> str:
        from apps.ai.team_duties import TeamDuties

        return TeamDuties.tester_slug()

    def brief(self, step: FlowStep, *, round_: int) -> str:
        return TesterBrief(step.task, round_=round_, most=self.MOST_ROUNDS).text()

    def done(self, step: FlowStep) -> str | None:
        progress = self._progress(step)
        return 'Every test case passed.' if progress.total and progress.passed == progress.total else None

    def progress(self, step: FlowStep) -> str:
        progress = self._progress(step)
        if not progress.total:
            return ''
        left = progress.total - progress.passed - progress.failed
        return (
            f'So far {progress.passed} of {progress.total} test cases passed and {progress.failed} failed; {left} are '
            'not run yet. Run only those, and any that failed once they are fixed.'
        )

    def unfinished(self, step: FlowStep) -> str:
        if self._progress(step).failed:
            return 'The tester failed a test case but left the ticket in Test.'
        return 'The tester stopped before every test case was run.'

    @staticmethod
    def _progress(step: FlowStep):
        from apps.sprints.services.checks.qa_checklist_service import QaChecklistService

        return QaChecklistService().progress(step.task)
