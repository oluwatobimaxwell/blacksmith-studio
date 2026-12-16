"""`ChangeProposal` — changes to the project's environments and servers proposed as one card the developer confirms,
each checked for them, and waited on."""

from __future__ import annotations

from typing import Any

from studio.agent.tools.base import StudioContext, ToolResult
from studio.agent.tools.infrastructure.support.infrastructure_waits import InfrastructureWaits

__all__ = ['ChangeProposal']


class ChangeProposal:
    @staticmethod
    def propose(ctx: StudioContext, changes: list[dict[str, Any]], *, title: str = '', why: str = '') -> ToolResult:
        from apps.deployments.errors import ProposalRefused
        from apps.deployments.services.agent import AgentProposals
        from apps.sprints.services import TaskRunService
        from apps.sprints.utils.subject_ids import branch_of, runs_of

        try:
            proposal = AgentProposals().propose(
                project=ctx.project, chat=runs_of(ctx.subject), run=TaskRunService.live_run_for(ctx.subject),
                actor=ctx.user, branch=branch_of(ctx.subject) or '', title=title, why=why, changes=changes,
            )
        except ProposalRefused as refused:
            return ToolResult.said(str(refused), 409)
        return InfrastructureWaits.proposal(proposal.pk, 'Waiting for the developer to confirm.')
