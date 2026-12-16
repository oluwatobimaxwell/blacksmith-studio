"""`ReviewPlan` — whether pull requests get reviewed in this workspace,
asked in one place for everything that depends on it.

Every plan includes code review; a workspace whose trial ended or whose
payment is long overdue gets none. Then nothing waits on a review: the
ticket can't move to In review, Done doesn't ask for an approval, and no
walkthrough is owed, since an approved review is what opens one.
"""

from __future__ import annotations

from apps.sprints.models import Task
from utils.capabilities import Capabilities

__all__ = ['ReviewPlan']


class ReviewPlan:
    CAPABILITY = 'plan.can_create'

    @classmethod
    def allows(cls, task: Task) -> bool:
        project = task.sprint.project
        return Capabilities.for_user(project.user).allows(cls.CAPABILITY, project=project)

    @classmethod
    def require(cls, task: Task) -> None:
        """Raise the 402 when the workspace's standing stops reviews."""
        project = task.sprint.project
        Capabilities.for_user(project.user).require(cls.CAPABILITY, project=project)
