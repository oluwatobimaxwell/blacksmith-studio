"""`InfrastructureWaits` — what an infrastructure tool waits on, named as it is asked again: a change the developer
confirms, a deploy, or a command on the server."""

from __future__ import annotations

from typing import Any

from studio.agent.tools.base import StudioContext, ToolResult

__all__ = ['InfrastructureWaits']

PROPOSAL = 'proposal'
DEPLOY = 'deploy'
COMMAND = 'command'


class InfrastructureWaits:
    @classmethod
    def proposal(cls, proposal_id: Any, message: str) -> ToolResult:
        return ToolResult.waiting(cls.named(PROPOSAL, proposal_id), message)

    @classmethod
    def deploy(cls, deployment_id: Any, message: str) -> ToolResult:
        return ToolResult.waiting(cls.named(DEPLOY, deployment_id), message)

    @classmethod
    def command(cls, command_id: Any, message: str) -> ToolResult:
        return ToolResult.waiting(cls.named(COMMAND, command_id), message)

    @classmethod
    def watched_deploy(cls, ctx: StudioContext, deployment_id: Any) -> ToolResult:
        return cls._deploy(ctx, str(deployment_id))

    @staticmethod
    def named(kind: str, item_id: Any) -> str:
        return f'{kind}/{item_id}'

    @classmethod
    def again(cls, ctx: StudioContext, waiting_on: str) -> ToolResult:
        kind, _, item_id = waiting_on.partition('/')
        answer = {PROPOSAL: cls._proposal, DEPLOY: cls._deploy, COMMAND: cls._command}.get(kind)
        if answer is None or not item_id:
            return ToolResult.said('Nothing of this chat waits under that name.', 404)
        return answer(ctx, item_id)

    @staticmethod
    def _proposal(ctx: StudioContext, proposal_id: str) -> ToolResult:
        from apps.deployments.services.agent import AgentProposals, ProposalWords
        from apps.sprints.utils.subject_ids import runs_of

        chat = runs_of(ctx.subject)
        AgentProposals.settle(chat)
        proposal = AgentProposals.find(chat, proposal_id)
        if proposal is None:
            return ToolResult.said('No proposal of this chat has that id.', 404)
        text, status = ProposalWords.told(proposal)
        return InfrastructureWaits.proposal(proposal_id, text) if status == 202 else ToolResult.said(text, status)

    @staticmethod
    def _deploy(ctx: StudioContext, deployment_id: str) -> ToolResult:
        """Waiting while it runs; how it ended once it has."""
        from apps.deployments.services.agent import AgentDeploys
        from apps.sprints.utils.subject_ids import branch_of

        deploys = AgentDeploys(ctx.project, ctx.user, branch_of(ctx.subject) or '')
        deployment = deploys.find(deployment_id)
        if deployment is None:
            return ToolResult.said('No deploy of this project has that id. Read `deployments` for the ids.', 404)
        if deploys.is_running(deployment):
            at = f' at {deployment.stage}' if deployment.stage else ''
            return InfrastructureWaits.deploy(deployment.pk, f'Deploy {deployment.pk} is still running{at}.')
        return ToolResult.said(deploys.told(deployment))

    @staticmethod
    def _command(ctx: StudioContext, command_id: str) -> ToolResult:
        """Waiting while it waits to be allowed or runs; what came of it after."""
        from apps.deployments.services import ServerCommands, ServerCommandWords
        from apps.deployments.services.server_commands import OPEN
        from apps.sprints.utils.subject_ids import runs_of

        chat = runs_of(ctx.subject)
        ServerCommands.settle(chat)
        command = ServerCommands.find(chat, command_id)
        if command is None:
            return ToolResult.said('No command of this chat has that id.', 404)
        if command.state in OPEN:
            return InfrastructureWaits.command(command.pk, f'The command is {command.state}.')
        return ToolResult.said(ServerCommandWords.told(command))
