"""How a teammate is described, on a training ground and on the job."""

from utils.by_mode import ByMode

#: What follows a teammate's name and role.
TEAMMATE_IDENTITY = ByMode(
    apprenticeship='training as {archetype}, focus {focus}',
    professional='role {focus}',
)
