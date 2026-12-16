"""`VariableChange` — setting or removing a variable of one of the project's environments; never a secret."""

from __future__ import annotations

from typing import Any

from apps.projects.models import Project

from apps.deployments.enums import ProposalChangeKind
from apps.deployments.services.agent_environment import AgentEnvironment
from apps.deployments.services.agent_variables import AgentVariables
from apps.deployments.services.deploy_setups import DeploySetups
from apps.deployments.services.deploy_targets import DeployTargets
from apps.deployments.services.agent.proposals.changes.proposal_change import ProposalChange

__all__ = ['VariableChange']

LONGEST_VALUE = 4000


class VariableChange(ProposalChange):
    def __init__(self, kind: str) -> None:
        self.kind = kind

    @property
    def removes(self) -> bool:
        return self.kind == ProposalChangeKind.REMOVE_VARIABLE

    def prepared(self, project: Project, branch: str, args: dict[str, Any]) -> dict[str, Any]:
        key = self.text(args, 'key', 120)
        if not key:
            raise self.refused('Give the variable to change, as `key`.')
        target = AgentEnvironment(project).pick(self.text(args, 'environment'))
        shared = args.get('shared') is True
        where = 'shared by every environment' if shared else f'on {target.name}'
        variables = AgentVariables(target, None)
        if self.removes:
            self._refuse_if(variables.remove_problem(key, shared=shared))
            return {'kind': self.kind, 'target': str(target.pk), 'key': key, 'shared': shared, 'summary': f'Remove {key} {where}'}
        value = str(args.get('value') or '')[:LONGEST_VALUE]
        self._refuse_if(variables.set_problem(key, value, shared=shared))
        return {'kind': self.kind, 'target': str(target.pk), 'key': key, 'value': value, 'shared': shared, 'summary': f'Set {key} to {value!r} {where}'}

    def _refuse_if(self, problem: tuple[str, int] | None) -> None:
        if problem is not None:
            raise self.refused(problem[0])

    def make(self, project: Project, user: Any, change: dict[str, Any]) -> tuple[str, Any]:
        target = DeployTargets.find(DeploySetups.of(project), change['target'])
        if target is None:
            raise self.refused('That environment is gone.')
        variables = AgentVariables(target, user)
        text, status = variables.remove(change['key'], shared=change['shared']) if self.removes else variables.set(change['key'], change['value'], shared=change['shared'])
        if status >= 400:
            raise self.refused(text)
        return text, None
