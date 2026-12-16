"""`AgentDeploys` — the agent deploying the branch of the chat it works in, and watching a deploy through to its end.

The branch is always the chat's own and the project the grant's: neither is ever taken from what the agent sends. A
deploy goes only to where the project's feature environments deploy, and only when that is its own workspace's.
"""

from __future__ import annotations

from typing import Any

from django.core.exceptions import ValidationError

from apps.projects.models import Project
from apps.sprints.services.tasks.branch_ownership import BranchOwnership

from apps.deployments.enums import DeploymentState, DeployTrigger
from apps.deployments.errors import DeployRefused
from apps.deployments.models import Deployment
from apps.deployments.services.feature_environments import FeatureEnvironments
from apps.deployments.services.log_digest import LogDigest
from apps.deployments.services.agent.server_scope import ServerScope

__all__ = ['AgentDeploys']

#: How many of a failed deploy's last lines the agent is given.
FAILED_LINES = 60


class AgentDeploys:
    NO_ONE = 'This chat acts for no one, so it cannot deploy.'

    def __init__(self, project: Project, actor: Any, branch: str) -> None:
        self._project = project
        self._actor = actor
        self._branch = branch

    def deploy(self, *, rebuild: bool = False) -> Deployment:
        """The branch's newest commit on its feature environment, or `DeployRefused` in a sentence."""
        if self._actor is None:
            raise DeployRefused(self.NO_ONE)
        if not self._branch:
            raise DeployRefused(FeatureEnvironments.NO_BRANCH)
        if not BranchOwnership.may_decide(self._actor, self._project, self._branch):
            raise DeployRefused(BranchOwnership.REFUSAL)
        ServerScope(self._project).require_feature()
        return FeatureEnvironments.deploy(self._project, self._branch, user=self._actor, trigger=DeployTrigger.AGENT, rebuild=rebuild)

    def find(self, deployment_id: str) -> Deployment | None:
        """One of this project's deploys; none for an id of another project's, or no id at all."""
        try:
            return Deployment.objects.select_related('environment').defer('log').filter(pk=deployment_id, environment__project=self._project).first()
        except (ValueError, ValidationError):
            return None

    @staticmethod
    def started(deployment: Deployment) -> str:
        return f'Deploying {deployment.branch} ({deployment.pk}).'

    @staticmethod
    def told(deployment: Deployment) -> str:
        """How a deploy that ended went, in words: where it serves, or where and why it failed, with its last lines."""
        if deployment.state == DeploymentState.SUCCEEDED:
            url = deployment.site_url
            return f'Deploy {deployment.pk} succeeded: {deployment.branch} at {deployment.commit_sha[:7]} is live' + (f' at {url}.' if url else '.')
        if deployment.state == DeploymentState.STOPPED:
            return f'Deploy {deployment.pk} was stopped before it finished.'
        stage = f' while it was at {deployment.stage}' + (f' ({deployment.stage_service})' if deployment.stage_service else '') if deployment.stage else ''
        why = f' Why: {deployment.error}' if deployment.error else ''
        tail = LogDigest(last=FAILED_LINES).text((deployment.log or '').splitlines())
        return f'Deploy {deployment.pk} failed{stage}.{why}\nIts last lines:\n{tail}'

    @staticmethod
    def is_running(deployment: Deployment) -> bool:
        return deployment.state == DeploymentState.RUNNING
