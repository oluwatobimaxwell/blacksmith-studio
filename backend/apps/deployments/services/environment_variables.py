"""`EnvironmentVariables` — an environment's variables: the project's shared ones, then its kind's on its deploy
target, then its own; each layer wins over the one before."""

from __future__ import annotations

from apps.previews.enums import VariableTarget
from apps.previews.models import PreviewVariable
from apps.previews.services import ReleaseVariables

from apps.deployments.models import Deployment, DeploySetup, DeployTarget, Environment
from apps.deployments.services.deploy_setups import DeploySetups
from apps.deployments.services.deploy_targets import DeployTargets
from apps.deployments.services.deployments import Deployments
from apps.deployments.services.variable_listing import EnvironmentVariableListing

__all__ = ['EnvironmentVariables']


class EnvironmentVariables:
    """`setup`, the project's, when the caller has it already, so its target is not read again."""

    def __init__(self, setup: DeploySetup | None = None) -> None:
        self._setup = setup

    def listing(self, environment: Environment) -> EnvironmentVariableListing:
        """With whether they changed since its last deploy that went live."""
        shared, target, own = self._layers(environment)
        return EnvironmentVariableListing(
            shared=shared, target=target, own=own,
            needs_redeploy=self.changed_since(environment, Deployments.served(environment)),
        )

    def changed_since(self, environment: Environment, deployment: Deployment | None) -> bool:
        """Whether what it reads now differs from what `deployment` was made with; never for none."""
        return deployment is not None and deployment.variables_digest != self.resolved(environment).digest

    def resolved(self, environment: Environment) -> ReleaseVariables:
        """As a deploy writes them: shared first, then its target's, then its own, so the later win a key set twice."""
        shared, target, own = self._layers(environment)
        return ReleaseVariables.of(shared + target + own)

    def secret_values(self, environment: Environment) -> list[str]:
        """Its secret variables' values, which nothing printed on its server may show."""
        variables = self.resolved(environment)
        compose = variables.values.get('compose', {})
        return sorted(compose[key] for key in variables.secret_keys if compose.get(key))

    @staticmethod
    def shared_of(project_id) -> list[PreviewVariable]:
        """Those every environment of the project reads."""
        return list(PreviewVariable.objects.filter(
            project_id=project_id, target=VariableTarget.COMPOSE, environment__isnull=True,
            deploy_target__isnull=True,
        ).order_by('key'))

    @staticmethod
    def of_target(target: DeployTarget | None) -> list[PreviewVariable]:
        """A deploy target's own, which every environment of its kind reads."""
        return list(PreviewVariable.objects.filter(deploy_target=target).order_by('key')) if target is not None else []

    def _layers(self, environment: Environment) -> tuple[list[PreviewVariable], list[PreviewVariable], list[PreviewVariable]]:
        """Shared, its target's, its own: each wins over the one before."""
        setup = self._setup or DeploySetups.of(environment.project)
        return self.shared_of(environment.project_id), self.of_target(DeployTargets.of(setup, environment.kind)), self._own(environment)

    @staticmethod
    def _own(environment: Environment) -> list[PreviewVariable]:
        return list(PreviewVariable.objects.filter(environment=environment).order_by('key'))
