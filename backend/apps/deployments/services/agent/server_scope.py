"""`ServerScope` — the servers an agent working on one project may know of and act on: only those of the
infrastructures the project deploys to, and only when they are its own workspace's, so nothing it does reaches another
project's or another workspace's server."""

from __future__ import annotations

from functools import cached_property

from apps.machines.models import Infrastructure, Machine
from apps.projects.models import Project

from apps.deployments.enums import EnvironmentKind
from apps.deployments.errors import DeployRefused
from apps.deployments.services.deploy_setups import DeploySetups

__all__ = ['ServerScope']


class ServerScope:
    """Every check is made here, from the project alone: no caller names a server or an infrastructure."""

    NO_FEATURE_TARGET = 'No server is set for feature environments yet. Pick one in Infrastructures first.'
    NOT_THIS_WORKSPACE = "The servers for feature environments are not this project's to use. Pick its own in Infrastructures."

    def __init__(self, project: Project) -> None:
        self._project = project

    @cached_property
    def _setup(self):
        return DeploySetups.of(self._project)

    def owns(self, infrastructure: Infrastructure | None) -> bool:
        """Whether this project may deploy to it: its workspace's, and the workspace's to share or this project's own;
        and every one of its servers its workspace's too."""
        if infrastructure is None:
            return False
        if infrastructure.organization_id != self._project.organization_id:
            return False
        if infrastructure.project_id not in (None, self._project.pk):
            return False
        return all(node.organization_id == self._project.organization_id for node in infrastructure.nodes.all())

    def target(self, kind: str) -> Infrastructure | None:
        """Where environments of `kind` deploy, when this project may use it; none otherwise."""
        infrastructure = DeploySetups.target(self._setup, kind)
        return infrastructure if self.owns(infrastructure) else None

    def require_feature(self) -> Infrastructure:
        """Where feature environments deploy, or `DeployRefused`: none set, or not this project's to use."""
        infrastructure = DeploySetups.target(self._setup, EnvironmentKind.FEATURE)
        if infrastructure is None:
            raise DeployRefused(self.NO_FEATURE_TARGET)
        if not self.owns(infrastructure):
            raise DeployRefused(self.NOT_THIS_WORKSPACE)
        return infrastructure

    def servers(self) -> list[tuple[Machine, list[str]]]:
        """Each server the project deploys to, once, with the kinds of environment that deploy there, in the order of
        the kinds."""
        found: dict[str, tuple[Machine, list[str]]] = {}
        for kind in (EnvironmentKind.PRODUCTION, EnvironmentKind.STAGING, EnvironmentKind.FEATURE):
            infrastructure = self.target(kind)
            if infrastructure is None:
                continue
            for node in sorted(infrastructure.nodes.all(), key=lambda each: each.created_at):
                found.setdefault(str(node.pk), (node, []))[1].append(EnvironmentKind(kind).label)
        return list(found.values())
