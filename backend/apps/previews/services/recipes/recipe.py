from __future__ import annotations

from abc import ABC, abstractmethod

from apps.previews.services.recipes.build_plan import BuildPlan
from apps.previews.services.recipes.plan_context import PlanContext
from apps.previews.services.recipes.preview_link import PreviewLink

__all__ = ['Recipe']


class Recipe(ABC):
    """How one kind of project is built and run."""

    #: Addons the app cannot start without, whatever is configured.
    required_addons: tuple[str, ...] = ()

    @abstractmethod
    def plan(self, context: PlanContext) -> BuildPlan:
        ...

    @abstractmethod
    def managed_values(self, context: PlanContext) -> dict[str, dict[str, str]]:
        """The variables the preview sets itself, by target, as they would be
        in `context`."""

    @abstractmethod
    def links(self, origin: str) -> list[PreviewLink]:
        """Where people reach what this project serves, under `origin`."""

    @abstractmethod
    def managed_keys(self) -> dict[str, frozenset[str]]:
        """The variable names the preview sets itself, by target. People
        cannot set these: the app would stop finding its own database."""
