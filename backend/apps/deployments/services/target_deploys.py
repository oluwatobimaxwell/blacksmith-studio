"""`TargetDeploys` — an environment's deploys: those to the records its type files them under, and deploying it."""

from __future__ import annotations

from typing import Any

from apps.deployments.enums import EnvironmentKind
from apps.deployments.errors import DeployRefused
from apps.deployments.models import Deployment, DeployTarget, Environment
from apps.deployments.services.deploy_targets import DeployTargets
from apps.deployments.services.deployments import Deployments
from apps.deployments.services.environment_deploys import EnvironmentDeploys
from apps.deployments.services.environments import Environments
from apps.deployments.services.target_deploy_listing import TargetDeployListing

__all__ = ['TargetDeploys']


class TargetDeploys:
    """Deploys are filed under the project's environment of a type, one per branch for features; an environment in
    Infrastructures has those of its type while the project's deploys of that type go to it. Its records and what they
    serve are read once for the life of the instance: make one for each read."""

    def __init__(self, target: DeployTarget) -> None:
        self._target = target
        self._environments: list[Environment] | None = None
        self._served: list[Deployment] | None = None

    def environments(self) -> list[Environment]:
        if self._environments is None:
            kind_goes_here = self._is_where_its_kind_goes()
            # A branch taken down is not among a feature environment's: it runs nowhere until deployed again.
            self._environments = list(Environment.objects.up().filter(project=self._target.setup.project, kind=self._target.kind)) if kind_goes_here else []
        return self._environments

    def listing(self) -> TargetDeployListing:
        return TargetDeployListing(
            deployments=Deployments.history(self.environments()),
            live=[str(deployment.pk) for deployment in self.served()],
        )

    def newest(self) -> Deployment | None:
        """Its newest deploy, of any branch for a feature environment."""
        return Deployment.objects.filter(environment__in=self.environments()).order_by('-created_at').first()

    def served(self) -> list[Deployment]:
        """Everything it serves now: one deploy, or one per branch for a feature environment."""
        if self._served is None:
            self._served = [deployment for environment in self.environments() if (deployment := Deployments.served(environment))]
        return self._served

    def serving(self) -> Deployment | None:
        """What it serves now: the newest of what its records serve."""
        return max(self.served(), key=lambda deployment: deployment.created_at, default=None)

    def refusal(self) -> str:
        """Why a Deploy button does not deploy it, empty when it does: a feature environment deploys each branch from its
        pull requests, nothing deploys to an other one by type, and the project's deploys of a type go to its oldest."""
        target = self._target
        if target.kind == EnvironmentKind.FEATURE:
            return "Each branch deploys here from its work's Preview page in the studio."
        if target.kind == EnvironmentKind.OTHER:
            return 'Nothing deploys to this type of environment yet.'
        holder = self._holder()
        if holder is not None and holder != target:
            return f"The project's {target.get_kind_display().lower()} deploys go to {holder.name}, so nothing deploys here."
        return ''

    def deploy(self, *, user: Any = None, rebuild: bool = False) -> Deployment:
        """Its branch's newest commit, its type's record made the first time; with `rebuild`, its images built from
        scratch."""
        target = self._target
        if refused := self.refusal():
            raise DeployRefused(refused)
        if target.infrastructure_id is None:
            raise DeployRefused(f'Add a server to {target.name} first, under its Servers.')
        return EnvironmentDeploys().deploy(Environments.ensure(target.setup.project, target.kind), user=user, rebuild=rebuild)

    def _is_where_its_kind_goes(self) -> bool:
        holder = self._holder()
        return holder is None or holder == self._target

    def _holder(self) -> DeployTarget | None:
        """The oldest of its type. None when the setup was read before it was made, and so before any other of it."""
        return DeployTargets.of(self._target.setup, self._target.kind)
