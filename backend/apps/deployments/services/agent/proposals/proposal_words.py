"""`ProposalWords` — how a proposal stands, as the agent reads it while it waits: 202 until it is answered and any
deploy it started has ended."""

from __future__ import annotations

from apps.deployments.enums import ProposalState
from apps.deployments.models import AgentProposal
from apps.deployments.services.agent.agent_deploys import AgentDeploys

__all__ = ['ProposalWords']


class ProposalWords:
    @staticmethod
    def told(proposal: AgentProposal) -> tuple[str, int]:
        if proposal.state == ProposalState.WAITING:
            return 'Waiting for the developer to confirm.', 202
        if proposal.state == ProposalState.DECLINED:
            return 'The developer declined, so nothing was changed. Ask what they want instead.', 200
        if proposal.state == ProposalState.EXPIRED:
            return 'Nobody answered in time, so nothing was changed.', 200
        deployment = proposal.deployment
        if deployment is not None and AgentDeploys.is_running(deployment):
            return f'Confirmed. Deploy {deployment.pk} is still running.', 202
        ended = f'\n{AgentDeploys.told(deployment)}' if deployment is not None else ''
        how = 'Confirmed and done' if proposal.state == ProposalState.APPLIED else 'Confirmed, but not all of it could be done'
        return f'{how}:\n{proposal.result}{ended}', 200
