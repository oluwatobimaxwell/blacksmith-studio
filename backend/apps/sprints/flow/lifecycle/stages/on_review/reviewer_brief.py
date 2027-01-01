"""`ReviewerBrief` — what Review's reviewer is asked in the ticket's chat (`ReviewerAsk`), with the round it is on: on
the last, findings that still stand go to the ticket's owner rather than back to Build again."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.stages.common.stage_agent_brief import StageAgentBrief
from apps.sprints.models import TaskStatus
from apps.sprints.services.chats.reviewer_ask import ReviewerAsk

__all__ = ['ReviewerBrief']


class ReviewerBrief(StageAgentBrief):
    def text(self) -> str:
        ask = ReviewerAsk(self._task)
        return f'{ask.what()}\n\n{ask.how()}\n\n{self._ending()}\n\n{ask.NO_CHANGES}'

    def _ending(self) -> str:
        return super()._ending(
            when='Once you have read the change',
            first='Nothing to fix: post the review with no findings. It approves, and the ticket moves on by itself '
            'once CI passes.',
            back=f'Something to fix: post the review with its findings. The ticket goes back to '
            f'{TaskStatus.BUILD.label}, and its teammate is given them.',
            last='Something still to fix: do not post the review',
            after='The change cannot be read (no branch, no access), or only a person can judge it: hand the ticket '
            'to its owner with `hand_ticket_back`, saying why.',
        )
