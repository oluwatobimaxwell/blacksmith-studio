"""An environment ready on the host, and the plan to build into it."""

from __future__ import annotations

from apps.billing.plans import PreviewSizeSpec

from apps.previews.models import PreviewEnvironment
from apps.previews.services.environments import PreviewPlan, PreviewSecrets
from apps.previews.services.host import PreviewHostClient
from apps.previews.services.preview_config import PreviewConfig
from apps.previews.services.recipes import PlanContext, RecipeResolver
from apps.previews.services.variables import PreviewVariables
from apps.previews.services.releases.planned_release import PlannedRelease

__all__ = ['ReleasePlanner']


class ReleasePlanner:
    DATABASE = 'app'

    def __init__(self, *, host: PreviewHostClient, config: PreviewConfig) -> None:
        self._host = host
        self._config = config
        self._secrets = PreviewSecrets(config)

    def plan(self, environment: PreviewEnvironment) -> PlannedRelease | None:
        """None when the project has no recipe any more. Raises
        `PreviewHostError` when the host cannot ready the environment."""
        recipe = RecipeResolver().for_project(environment.project)
        if recipe is None:
            return None
        size = PreviewPlan.for_project(environment.project).size
        addons = sorted(set(recipe.required_addons) | set(self._config.addons))
        if size is not None and not size.has_redis:
            addons = [one for one in addons if one != 'redis']
        variables = PreviewVariables().for_release(environment.project)
        secrets = self._secrets.for_environment(environment)
        reached = self._host.ensure(
            environment.ref, hostname=environment.hostname, addons=self._addon_specs(addons, secrets['postgres'], size),
        )
        environment.addons = reached.get('addons') or {}
        environment.save(update_fields=['addons', 'updated_at'])
        build = recipe.plan(PlanContext(
            hostname=environment.hostname,
            origin=environment.url,
            addons=environment.addons,
            secrets=secrets,
            variables=variables.values,
            secret_keys=variables.secret_keys,
        ))
        return PlannedRelease(build=build, variables_digest=variables.digest, size=size)

    def _addon_specs(self, addons: list[str], password: str, size: PreviewSizeSpec | None) -> dict[str, dict]:
        return {kind: self._addon_spec(kind, password, size) for kind in addons}

    def _addon_spec(self, kind: str, password: str, size: PreviewSizeSpec | None) -> dict:
        if kind == 'postgres':
            return {'db': self.DATABASE, 'user': self.DATABASE, 'password': password}
        if kind == 'redis' and size is not None:
            return {'memory_mb': size.redis_mb}
        return {}
