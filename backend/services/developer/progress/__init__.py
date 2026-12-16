"""Agent work in a container, reported as it happens.

A code review and an implementation run both spend minutes in a
container with somebody watching. Each step becomes one sentence, kept
in a short trail so a panel opened late is not empty, and sent to the
frontend. The two flows differ only in what they key their steps by.

The run's phases live on the model, in `apps.sprints.models`: a models
module importing this package would pull the whole developer service
in with it.
"""

from .reporter import WorkProgress
from .review import ReviewProgress, ReviewTrail
from .run import RunProgress, RunTrail
from .stream_end import StreamEnd
from .trail import TrailStep, WorkTrail

__all__ = [
    'ReviewProgress',
    'ReviewTrail',
    'RunProgress',
    'RunTrail',
    'StreamEnd',
    'TrailStep',
    'WorkProgress',
    'WorkTrail',
]
