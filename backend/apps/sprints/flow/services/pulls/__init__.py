"""The stages a Flow board fills with new work on its own, in the order they are filled: Build before Plan, so room
opened is taken by work owed it before more is started behind it. A move a full stage turned away waits in that stage's
queue instead (`StageQueue`), let in before these run."""

from .pull_into_build import PullIntoBuild
from .pull_into_plan import PullIntoPlan

PULLS = (
    PullIntoBuild(),
    PullIntoPlan(),
)

__all__ = ['PULLS', 'PullIntoBuild', 'PullIntoPlan']
