from __future__ import annotations

from dataclasses import dataclass

from apps.previews.services.recipes.service_plan import ServicePlan

__all__ = ['BuildPlan']


@dataclass(frozen=True)
class BuildPlan:
    """What a recipe hands the preview host: a build context and what to run."""

    #: Path in the build context → content. Written over the source.
    files: dict[str, str]
    dockerfile: str
    targets: tuple[str, ...]
    build_args: dict[str, str]
    services: tuple[ServicePlan, ...]
