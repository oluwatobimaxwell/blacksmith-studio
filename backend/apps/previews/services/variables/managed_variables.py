"""The variables the preview sets itself, for a project: their names, and
their values where nothing secret is in them."""

from __future__ import annotations

from apps.projects.models import Project

from apps.previews.services.environments import PreviewEnvironments
from apps.previews.services.recipes import BUILD_ONLY, PlanContext, RecipeResolver
from apps.previews.services.variables.managed_variable import ManagedVariable

__all__ = ['ManagedVariables']


class ManagedVariables:
    def for_project(self, project: Project) -> dict[str, frozenset[str]]:
        recipe = RecipeResolver().for_project(project)
        if recipe is None:
            return {'backend': frozenset(), 'frontend': frozenset()}
        return recipe.managed_keys()

    def described(self, project: Project) -> list[ManagedVariable]:
        """Rendered with stand-ins for the secrets, so the real ones are
        never needed here: a value carrying a stand-in is a secret one."""
        recipe = RecipeResolver().for_project(project)
        if recipe is None:
            return []
        environment = PreviewEnvironments.find(project)
        if environment is None or not environment.addons:
            return [
                ManagedVariable(target=target, key=key, value=None, is_secret=False)
                for target, keys in recipe.managed_keys().items() for key in sorted(keys)
            ]
        context = PlanContext(
            hostname=environment.hostname, origin=environment.url, addons=environment.addons, secrets={},
        ).for_build()
        return [
            ManagedVariable(target=target, key=key, value=None if BUILD_ONLY in value else value, is_secret=BUILD_ONLY in value)
            for target, pairs in recipe.managed_values(context).items()
            for key, value in sorted(pairs.items())
        ]
