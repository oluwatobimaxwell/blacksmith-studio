"""Production's deploys over the window, from the deploy figures every page shares."""

from __future__ import annotations

from datetime import datetime

from apps.projects.models import Project

from apps.projects.services.project_dashboard.result.production_deploys import ProductionDeploys


class DeployMetricsBuilder:
    def build(self, *, project: Project, start: datetime, end: datetime) -> ProductionDeploys | None:
        # Here, not at the top: the projects services load before the deployments app is ready.
        from apps.deployments.enums import EnvironmentKind
        from apps.deployments.models import DeploySetup
        from apps.deployments.services import (
            DeployMetrics,
            DeployTargets,
            TargetDeploys,
        )

        # Read as it is: a dashboard never makes the project's deploy setup.
        setup = DeploySetup.objects.prefetch_related('targets').filter(project=project).first()
        production = DeployTargets.of(setup, EnvironmentKind.PRODUCTION) if setup else None
        if production is None:
            return None
        return ProductionDeploys(environment=production.name, figures=DeployMetrics.of(TargetDeploys(production).environments(), start, end))
