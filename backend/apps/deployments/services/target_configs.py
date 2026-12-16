"""`TargetConfigs` — what `{env.configs…}` names for an environment in Infrastructures while nothing is deploying: its
own address and branch, or, for a feature environment, what every branch gets with `<branch>` in place of each's."""

from __future__ import annotations

from apps.machines.services import Infrastructures
from apps.previews.services import PreviewSource

from apps.deployments.enums import EnvironmentKind
from apps.deployments.models import DeployTarget
from apps.deployments.services.compose_services import ComposeServices
from apps.deployments.services.deploy_targets import DeployTargets
from apps.deployments.services.environment_configs import EnvironmentConfigs
from apps.deployments.services.environment_labels import EnvironmentLabels
from apps.deployments.services.port_assignments import PortAssignments
from apps.deployments.services.target_deploys import TargetDeploys
from apps.deployments.services.web_entries import WebEntries

__all__ = ['TargetConfigs']

#: In place of a feature environment's branch, and of the part of its address the branch is given.
PER_BRANCH = '<branch>'


class TargetConfigs:
    @staticmethod
    def of(target: DeployTarget) -> EnvironmentConfigs:
        """Its Compose file read on its branch, or the default one, if a value names one of its services."""
        setup = target.setup
        project = setup.project
        is_feature = target.kind == EnvironmentKind.FEATURE
        recorded = None if is_feature else next(iter(TargetDeploys(target).environments()), None)
        settings = PortAssignments.shown(recorded, DeployTargets.settings_of(setup, target))
        label = PER_BRANCH if is_feature else (recorded.label if recorded else EnvironmentLabels.of(project, target.kind))
        branch = PER_BRANCH if is_feature else (target.branch or PreviewSource(project).default_branch())
        return EnvironmentConfigs(
            name=label, kind=target.kind, branch=branch, settings=settings,
            machine=Infrastructures.node(target.infrastructure), web=WebEntries.of(label, settings.web_services),
            read_services=lambda: ComposeServices().read(project, settings.compose_file, '' if is_feature else branch),
        )
