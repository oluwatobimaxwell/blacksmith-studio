"""`AgentReferences` — every `{env…}` reference an environment's variables can use, each with what it gives there now,
or why it cannot be used, for a teammate to pick a real one rather than guess."""

from __future__ import annotations

from apps.previews.services.variables.variable_reference_syntax import SERVICE_FIELDS

from apps.deployments.enums import EnvironmentKind
from apps.deployments.models import DeployTarget
from apps.deployments.services.target_configs import PER_BRANCH, TargetConfigs
from apps.deployments.services.variable_resolution import VariableResolution

__all__ = ['AgentReferences']


class AgentReferences:
    def __init__(self, target: DeployTarget) -> None:
        self._target = target

    def listing(self) -> str:
        configs = TargetConfigs.of(self._target)
        texts = [f'env.configs.{field}' for field in configs.environment_fields()]
        texts += [f'env.configs.services.{service}.{field}' for service in configs.service_names() for field in SERVICE_FIELDS]
        resolved = VariableResolution({text: f'{{{text}}}' for text in texts}, configs).resolve_each()
        lines = [each.problem if each.problem else f'{{{each.key}}} = {each.value}' for each in resolved]
        return '\n'.join([f'References {self._target.name} can use, with what each gives there now:', *lines, '', self._note()])

    def _note(self) -> str:
        if self._target.kind == EnvironmentKind.FEATURE:
            return (
                f'{self._target.name} deploys each branch on its own: {PER_BRANCH} stands for the part each branch gets, '
                'so its addresses and ports differ per branch. Write a reference for them, never a value.'
            )
        return 'Write a reference rather than the value it gives, so the variable stays right when the address or port changes.'
