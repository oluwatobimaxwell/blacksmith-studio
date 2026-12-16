"""`TargetVariablePreview` — an environment's variables in Infrastructures as its deploys would write them, each with
a reference shown resolved, a secret's hidden, or why it cannot be resolved."""

from __future__ import annotations

from apps.previews.services import ReleaseVariables, VariableReferenceSyntax

from apps.deployments.models import DeployTarget
from apps.deployments.services.resolved_variable import ResolvedVariable
from apps.deployments.services.target_configs import TargetConfigs
from apps.deployments.services.target_variable_listing import TargetVariableListing
from apps.deployments.services.target_variables import TargetVariables
from apps.deployments.services.variable_resolution import VariableResolution

__all__ = ['TargetVariablePreview']


class TargetVariablePreview:
    """The layers its Variables page lists, shared under its own; a branch's own, set on the branch, are not among them.
    With no reference among them, nothing is read: the Compose file and the default branch are only asked for then."""

    def __init__(self, target: DeployTarget) -> None:
        self._target = target

    def resolved(self, listing: TargetVariableListing | None = None) -> list[ResolvedVariable]:
        """`listing`, its variables when the caller has read them already."""
        values, secret_keys = self._values(listing)
        if not any(VariableReferenceSyntax.has_references(value) for value in values.values()):
            return []
        return VariableResolution(values, TargetConfigs.of(self._target), secret_keys).resolve_each()

    def problem(self, key: str, value: str, listing: TargetVariableListing | None = None) -> str:
        """Why `key` set to `value` could not be resolved, before it is saved; '' when it could, or holds no reference."""
        if not VariableReferenceSyntax.has_references(value):
            return ''
        values, secret_keys = self._values(listing)
        return VariableResolution({**values, key: value}, TargetConfigs.of(self._target), secret_keys).problem(key)

    def _values(self, listing: TargetVariableListing | None) -> tuple[dict[str, str], frozenset[str]]:
        listing = listing or TargetVariables(self._target).listing()
        layered = ReleaseVariables.of([*listing.shared, *listing.own])
        return layered.values.get('compose', {}), layered.secret_keys
