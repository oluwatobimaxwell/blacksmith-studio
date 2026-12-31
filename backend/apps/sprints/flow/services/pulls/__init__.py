"""The stages a Flow board fills on its own, in the order they are filled: work further on first, so room opened in
a stage is taken by work owed it before more is started behind it."""

from apps.sprints.models import FlowDraftPart, TaskStatus

from .pull_approved import PullApproved
from .pull_into_build import PullIntoBuild
from .pull_into_plan import PullIntoPlan
from .pull_past_review import PullPastReview
from .pull_past_test import PullPastTest

PULLS = (
    PullPastTest(),
    PullPastReview(TaskStatus.DEPLOY),
    PullPastReview(TaskStatus.TEST),
    PullApproved(FlowDraftPart.SPEC),
    PullIntoBuild(),
    PullApproved(FlowDraftPart.INTENT),
    PullIntoPlan(),
)

__all__ = ['PULLS', 'PullApproved', 'PullIntoBuild', 'PullIntoPlan', 'PullPastReview', 'PullPastTest']
