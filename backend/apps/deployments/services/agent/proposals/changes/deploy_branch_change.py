"""`DeployBranchChange` — deploying the chat's branch to its feature environment, for the branch's own decider."""

from __future__ import annotations

from typing import Any

from apps.projects.models import Project
from apps.sprints.services.tasks.branch_ownership import BranchOwnership

from apps.deployments.enums import ProposalChangeKind
from apps.deployments.services.agent.agent_deploys import AgentDeploys
from apps.deployments.services.agent.server_scope import ServerScope
from apps.deployments.services.agent.proposals.changes.proposal_change import ProposalChange

__all__ = ['DeployBranchChange']


class DeployBranchChange(ProposalChange):
    kind = ProposalChangeKind.DEPLOY_BRANCH

    def prepared(self, project: Project, branch: str, args: dict[str, Any]) -> dict[str, Any]:
        if not branch:
            raise self.refused('Push this work to its branch first: a branch deploys once it has commits.')
        ServerScope(project).require_feature()
        rebuild = args.get('rebuild') is True
        return {'kind': self.kind, 'branch': branch, 'rebuild': rebuild, 'summary': f'Deploy {branch} to its feature environment' + (', images built from scratch' if rebuild else '')}

    def may_make(self, user: Any, project: Project, change: dict[str, Any]) -> bool:
        return user is not None and BranchOwnership.may_decide(user, project, change['branch'])

    def make(self, project: Project, user: Any, change: dict[str, Any]) -> tuple[str, Any]:
        deployment = AgentDeploys(project, user, change['branch']).deploy(rebuild=change.get('rebuild') is True)
        return AgentDeploys.started(deployment), deployment
