"""`ReleaserBrief` — what the releaser of an automatic Deploy is asked: merge the ticket's pull request, or decide what
stands in the way of it."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.stages.common.stage_agent_brief import StageAgentBrief

__all__ = ['ReleaserBrief']


class ReleaserBrief(StageAgentBrief):
    def text(self) -> str:
        task = self._task
        return '\n\n'.join(
            [
                f'Ship the ticket {task.code}: {task.title}. Its code review, CI and test cases passed, and nobody is '
                'watching this stage, so you merge it in place of its owner. Merging puts the change live wherever '
                'the repository deploys on merge.',
                'Merge it with `merge_pull_request`. It merges only once every check still passes on the latest '
                'commit and GitHub can merge it; otherwise it says what stands in the way. The ticket moves to Done '
                'when it merges.',
                self._ending(),
                'Do not change any code yourself.',
            ]
        )

    def _ending(self) -> str:
        return super()._ending(
            when='If it does not merge',
            first='GitHub is still working out whether it can merge, or did not answer: try once more.',
            back='The branch needs work (conflicts or a branch behind its base, a CI check that failed after a push): '
            'read what failed with `ci_report` when it is CI, say in your reply exactly what the teammate has to fix, '
            'then move the ticket back to Build with `set_task_status`.',
            last='The branch needs work',
            after="Only a person can unblock it (the repository's branch rules, such as a required review on GitHub, "
            'access you do not have, a refusal you cannot read): hand the ticket to its owner with `hand_ticket_back`, '
            'saying what they need to do.',
        )
