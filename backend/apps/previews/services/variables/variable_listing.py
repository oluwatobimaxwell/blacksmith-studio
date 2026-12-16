from __future__ import annotations

from dataclasses import dataclass

from apps.previews.models import PreviewVariable
from apps.previews.services.variables.managed_variable import ManagedVariable

__all__ = ['VariableListing']


@dataclass(frozen=True)
class VariableListing:
    """A project's variables, the names the preview keeps for itself, and
    whether the live deploy is older than the latest change."""

    variables: list[PreviewVariable]
    managed: list[ManagedVariable]
    needs_redeploy: bool
