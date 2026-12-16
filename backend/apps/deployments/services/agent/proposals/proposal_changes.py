"""`ProposalChanges` — the change of each kind the agent may propose; any other kind is refused."""

from __future__ import annotations

from apps.deployments.enums import ProposalChangeKind
from apps.deployments.errors import ProposalRefused
from apps.deployments.services.agent.proposals.changes import (
    BuildSettingsChange,
    DeployBranchChange,
    EnvironmentChange,
    ProposalChange,
    UseServerChange,
    VariableChange,
)

__all__ = ['ProposalChanges']

_CHANGES: dict[str, ProposalChange] = {
    ProposalChangeKind.DEPLOY_BRANCH: DeployBranchChange(),
    ProposalChangeKind.SET_VARIABLE: VariableChange(ProposalChangeKind.SET_VARIABLE),
    ProposalChangeKind.REMOVE_VARIABLE: VariableChange(ProposalChangeKind.REMOVE_VARIABLE),
    ProposalChangeKind.ADD_ENVIRONMENT: EnvironmentChange(ProposalChangeKind.ADD_ENVIRONMENT),
    ProposalChangeKind.CHANGE_ENVIRONMENT: EnvironmentChange(ProposalChangeKind.CHANGE_ENVIRONMENT),
    ProposalChangeKind.USE_SERVER: UseServerChange(),
    ProposalChangeKind.BUILD_SETTINGS: BuildSettingsChange(),
}


class ProposalChanges:
    @staticmethod
    def of(kind: str) -> ProposalChange:
        change = _CHANGES.get(kind)
        if change is None:
            raise ProposalRefused(f'Unknown change: {kind}. One of {", ".join(_CHANGES)}.')
        return change
