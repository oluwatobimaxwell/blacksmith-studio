"""`TargetVariables` — the variables one kind of a project's environments shares on its deploy target, between those
every environment shares and each environment's own."""

from __future__ import annotations

from typing import Any

from apps.previews.enums import VariableTarget
from apps.previews.models import PreviewVariable
from apps.previews.services import ImportResult, PreviewVariables

from apps.deployments.models import DeployTarget
from apps.deployments.services.environment_variables import EnvironmentVariables
from apps.deployments.services.target_variable_listing import TargetVariableListing

__all__ = ['TargetVariables']


class TargetVariables:
    """`shared` adds to those every environment reads instead of its own. Changing or removing one is the preview
    endpoint's, which takes any of the project's variables."""

    def __init__(self, target: DeployTarget) -> None:
        self._target = target

    def listing(self) -> TargetVariableListing:
        return TargetVariableListing(
            shared=EnvironmentVariables.shared_of(self._target.setup.project_id),
            own=EnvironmentVariables.of_target(self._target),
        )

    def create(self, *, key: str, value: str, is_secret: bool, shared: bool = False, user: Any) -> PreviewVariable:
        return PreviewVariables().create(
            self._target.setup.project, target=VariableTarget.COMPOSE, deploy_target=self._own_unless(shared),
            key=key, value=value, is_secret=is_secret, user=user,
        )

    def import_text(self, *, text: str, is_secret: bool, shared: bool = False, user: Any) -> ImportResult:
        return PreviewVariables().import_text(
            self._target.setup.project, target=VariableTarget.COMPOSE, deploy_target=self._own_unless(shared),
            text=text, is_secret=is_secret, user=user,
        )

    def _own_unless(self, shared: bool) -> DeployTarget | None:
        return None if shared else self._target
