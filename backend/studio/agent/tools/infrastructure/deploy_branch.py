"""`deploy_branch` — the chat's branch deployed to its own feature environment, and watched until it ends."""

from __future__ import annotations

from typing import ClassVar

from studio.agent.tools.base import (
    Effect,
    Permissions,
    StudioContext,
    ToolResult,
    checked,
)
from studio.agent.tools.infrastructure.support import (
    ChangeProposal,
    InfrastructureWaits,
    ProposalArguments,
    WaitingTool,
)

__all__ = ['DeployBranchTool']


class DeployBranchTool(WaitingTool):
    name: ClassVar[str] = 'deploy_branch'
    description: ClassVar[str] = (
        "Deploy this chat's branch, its newest pushed commit, to its own feature environment, and wait until the deploy "
        'ends: the answer says it is live and where, or where it failed, why, and its last log lines. Push your commits '
        "first. A branch's first deploy is shown to the developer to confirm, and waits for them; a branch already up "
        'deploys again at once. `rebuild` builds its images from scratch.'
    )
    effect = Effect.WRITE
    permissions = [Permissions.VIEW_ENVIRONMENT]

    class Arguments(ProposalArguments):
        rebuild: bool = False

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        """A branch already up deploys again at once; its first deploy is proposed and waits for the developer."""
        from apps.deployments.errors import DeployRefused
        from apps.deployments.services import FeatureEnvironments
        from apps.deployments.services.agent import AgentDeploys
        from apps.sprints.utils.subject_ids import branch_of

        branch = branch_of(ctx.subject) or ''
        environment = FeatureEnvironments.for_branch(ctx.project, branch) if branch else None
        if environment is None or not environment.is_up:
            return ChangeProposal.propose(ctx, [{'kind': 'deploy_branch', 'rebuild': args.rebuild}], why=args.why)
        deploys = AgentDeploys(ctx.project, ctx.user, branch)
        try:
            deployment = deploys.deploy(rebuild=args.rebuild)
        except DeployRefused as refused:
            return ToolResult.said(str(refused), 409)
        return InfrastructureWaits.deploy(deployment.pk, deploys.started(deployment))
