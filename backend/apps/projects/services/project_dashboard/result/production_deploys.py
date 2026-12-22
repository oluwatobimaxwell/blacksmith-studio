from __future__ import annotations

from dataclasses import dataclass
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    # Only named: the projects services load before the deployments app is ready.
    from apps.deployments.services.deploy_figures import DeployFigures


@dataclass(frozen=True)
class ProductionDeploys:
    """How production delivered: the environment the project's production deploys go to, by its name."""

    environment: str
    figures: DeployFigures
