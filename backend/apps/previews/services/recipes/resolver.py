"""Which recipe builds a project, or none."""

from __future__ import annotations

from apps.projects.models import Project

from apps.previews.services.recipes.scaffold_recipe import ScaffoldRecipe
from apps.previews.services.recipes.recipe import Recipe

__all__ = ['RecipeResolver']


class RecipeResolver:
    def for_project(self, project: Project) -> Recipe | None:
        return ScaffoldRecipe.for_project(project)
