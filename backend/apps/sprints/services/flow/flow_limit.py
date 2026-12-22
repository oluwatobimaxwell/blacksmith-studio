from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class FlowLimit:
    """How many tickets one stage may hold, and where the number comes from."""

    stage: str
    limit: int
    people: int
    per_person: int
    #: The fixed number or the team's, before Build is held to the sandboxes.
    wanted: int
    #: The sandboxes a workspace may have, when they set Build's limit.
    sandboxes: int | None = None
    #: Set by somebody who manages sprints, in place of the number worked out from the team.
    fixed: bool = False
