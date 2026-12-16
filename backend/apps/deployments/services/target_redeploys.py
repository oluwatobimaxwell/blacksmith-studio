"""`TargetRedeploys` — the environments an environment's settings reach that run what it was before a setting or a
variable changed, and deploying them again so they take it."""

from __future__ import annotations

from apps.deployments.models import Deployment, DeployTarget, Environment
from apps.deployments.services.deploy_targets import DeployTargets
from apps.deployments.services.environment_deploys import EnvironmentDeploys
from apps.deployments.services.environment_variables import EnvironmentVariables

__all__ = ['TargetRedeploys']


class TargetRedeploys:
    @staticmethod
    def stale(target: DeployTarget) -> list[Environment]:
        """Those of its kind last deployed before its settings changed, or with variables other than they read now,
        while the project's deploys of that kind go to it; none that were never deployed, which take it on their first."""
        if DeployTargets.of(target.setup, target.kind) != target:
            return []
        variables = EnvironmentVariables(target.setup)
        environments = Environment.objects.filter(project=target.setup.project, kind=target.kind)
        return [
            environment
            for environment in environments
            if (last := Deployment.objects.filter(environment=environment).order_by('-created_at').first()) is not None
            and ((target.changed_at is not None and last.created_at < target.changed_at) or variables.changed_since(environment, last))
        ]

    def redeploy(self, target: DeployTarget, *, user=None) -> list[Deployment]:
        """Each of them deployed again, on its own branch's newest commit."""
        return [EnvironmentDeploys().deploy(environment, user=user) for environment in self.stale(target)]
