"""The stages a Flow board fills on its own, in the order they are filled: work further on first, so room opened in
Build is taken before more is planned."""

import functools
import operator

from .pull_into_build import PullIntoBuild
from .pull_into_plan import PullIntoPlan

PULLS = (PullIntoBuild(), PullIntoPlan())

#: The projects that fill some stage on their own.
PULLING = functools.reduce(operator.or_, (pull.switched_on for pull in PULLS))

__all__ = ['PULLING', 'PULLS', 'PullIntoBuild', 'PullIntoPlan']
