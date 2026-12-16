"""`DeployFigures` — how a set of environments delivered over a window: how often it deployed, how often a deploy
failed, how long one took to go live, and how long it stayed broken after one failed."""

from __future__ import annotations

from dataclasses import dataclass

__all__ = ['DeployFigures']


@dataclass(frozen=True)
class DeployFigures:
    #: Deploys started in the window.
    deploys: int
    per_week: float
    #: Of them, those that went live or failed.
    finished: int
    failed: int
    #: Failed of finished, as a whole percent; none before one finished.
    failure_rate: int | None
    go_live_median_seconds: int | None
    go_live_p90_seconds: int | None
    #: How long a failed deploy's environment waited for one that went live, median; one never followed by a good
    #: deploy is still down and left out.
    restore_median_seconds: int | None
    restores: int
    #: Its newest deploy failed, so it is down now.
    is_down: bool
