"""`TargetDeployListing` — what an environment's Deployments page in Infrastructures shows."""

from __future__ import annotations

from dataclasses import dataclass

from apps.deployments.models import Deployment

__all__ = ['TargetDeployListing']


@dataclass(frozen=True)
class TargetDeployListing:
    #: The newest deploys to it, across each of its branches for a feature environment.
    deployments: list[Deployment]
    #: Those its environments serve now.
    live: list[str]
