from __future__ import annotations

from dataclasses import dataclass

from apps.billing.plans import PreviewSizeSpec

from apps.previews.services.recipes import BuildPlan

__all__ = ['PlannedRelease']


@dataclass(frozen=True)
class PlannedRelease:
    build: BuildPlan
    #: The fingerprint of the variables the plan was made with.
    variables_digest: str
    #: What the project's plan lets each app container use; None for the host's defaults.
    size: PreviewSizeSpec | None = None
