"""`TesterBrief` — what the tester of an automatic Test is asked: run the ticket's test cases on its preview, pass or
fail each with what it saw, and send the ticket on, back, or to its owner."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.stages.common.stage_agent_brief import StageAgentBrief
from apps.sprints.models import TaskStatus

__all__ = ['TesterBrief']


class TesterBrief(StageAgentBrief):
    def text(self) -> str:
        task = self._task
        return '\n\n'.join(
            [
                f'Test the ticket {task.code}: {task.title}. Nobody is watching this stage, so you run its test cases '
                'in place of its owner. Read the ticket and its spec with `read_task` '
                f'({task.pk}).',
                self._cases(),
                'Run each case yourself on the preview with `use_preview`, taking its steps as a person would, and '
                'mark it with `mark_test_case`: passed or failed, with what you saw in `note` and the screenshot ids '
                'as evidence. Mark only what you ran.',
                self._ending(),
                'Do not change any code yourself.',
            ]
        )

    def _cases(self) -> str:
        from apps.sprints.services.checks.qa_checklist_service import QaChecklistService

        checklist = QaChecklistService()
        cases = list(checklist.cases(self._task))
        if not cases:
            return (
                'The ticket has no test cases yet. Write them first from its spec with `save_test_cases`, each with '
                f'`ticket` "{self._task.code}": what a person would check to accept it, one case per behaviour. Then '
                'run them.'
            )
        known = '\n\n'.join(checklist.as_listed(case) for case in cases)
        return f'Its test cases:\n\n{known}'

    def _ending(self) -> str:
        return super()._ending(
            when='When every case is marked',
            first='Every case passed: nothing more. The ticket moves on by itself once its code review and CI pass.',
            back=f'A case fails because of the change: move the ticket back to {TaskStatus.BUILD.label} with '
            '`set_task_status`. The teammate is given the failed cases and your notes.',
            last='A case fails because of the change',
            after='The preview is down, a case cannot be checked, or only a person can judge it: hand the ticket to '
            'its owner with `hand_ticket_back`, saying why.',
        )
