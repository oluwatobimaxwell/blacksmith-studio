"""`EnvironmentDeploys` — deploying an environment: its branch's newest commit, its variables, on the infrastructure its
kind deploys to: on its one server, or across its servers from their manager."""

from __future__ import annotations

import functools

from apps.machines.services import AgentVersion, Infrastructures
from apps.previews.services import PreviewSource

from apps.deployments.enums import DeploymentState, DeployTrigger, EnvironmentKind
from apps.deployments.errors import DeployRefused
from apps.deployments.models import Deployment, Environment
from apps.deployments.services.compose_deploys import ComposeDeploys
from apps.deployments.services.review_script import ReviewScript
from apps.deployments.services.compose_services import ComposeServices
from apps.deployments.services.deploy_setups import DeploySetups
from apps.deployments.services.deploy_targets import DeployTargets
from apps.deployments.services.environment_configs import EnvironmentConfigs
from apps.deployments.services.environment_variables import EnvironmentVariables
from apps.deployments.services.port_assignments import PortAssignments
from apps.deployments.services.service_placements import ServicePlacements
from apps.deployments.services.staging_data import StagingData
from apps.deployments.services.web_entries import WebEntries
from apps.deployments.services.web_ports import WebPorts
from apps.deployments.services.variable_resolution import VariableResolution

__all__ = ['EnvironmentDeploys']


class EnvironmentDeploys:
    def deploy(
        self, environment: Environment, *, user=None, trigger: str = DeployTrigger.BUTTON, commit_sha: str = '',
        copy_data: bool = False, rebuild: bool = False,
    ) -> Deployment:
        """The branch's newest commit, or `commit_sha` to deploy one again; with `copy_data`, its volumes started as a
        copy of staging's first; with `rebuild`, its images built from scratch, with no build cache and base images
        pulled again."""
        project = environment.project
        setup = DeploySetups.of(project)
        infrastructure = DeploySetups.target(setup, environment.kind)
        machine = Infrastructures.node(infrastructure)
        if machine is None:
            kind = EnvironmentKind(environment.kind)
            where = 'feature environments deploy' if kind == EnvironmentKind.FEATURE else f'{kind.label.lower()} deploys'
            raise DeployRefused(f'Pick where {where} in Settings first.')
        if not AgentVersion.can_deploy(machine):
            raise DeployRefused(
                f'{machine.name} runs an older version of Blacksmith Experience. Update it from your workspace '
                "settings, under Machines, then deploy again.",
            )
        settings = DeployTargets.settings(setup, environment.kind)
        opens_ports = 'ports' in settings.tuning or bool(settings.auto_ports)
        if (settings.tuning or settings.compose_files or settings.auto_ports) and not AgentVersion.tunes_deploys(machine) or (
            opens_ports and not AgentVersion.publishes_ports(machine)
        ):
            raise DeployRefused(
                f'{machine.name} runs an older runner, which cannot use what this target overrides. Update it from your '
                'workspace settings, under Machines, then deploy again.',
            )
        if rebuild and not AgentVersion.rebuilds_images(machine):
            raise DeployRefused(
                f'{machine.name} runs an older runner, which cannot rebuild images from scratch. Update it from your '
                'workspace settings, under Machines, then deploy again.',
            )
        if Deployment.objects.filter(environment=environment, state=DeploymentState.RUNNING).exists():
            raise DeployRefused('It is deploying now. Deploy again once that one ends.')
        moving = Infrastructures.moving(infrastructure)
        if moving:
            raise DeployRefused(moving)
        copy_from = StagingData.source(project, machine) if copy_data else ''
        source = PreviewSource(project)
        branch = DeployTargets.branch_for(setup, environment) or source.default_branch()
        commit = source.commit(commit_sha or branch, branch=branch)
        variables = EnvironmentVariables(setup).resolved(environment)
        # Read once, and only if ports are given, a web port is the file's, or a variable names a service.
        read_services = functools.cache(lambda: ComposeServices().read(project, settings.compose_file, commit.sha))
        settings = WebPorts.resolved(PortAssignments.applied(environment, machine, settings, read_services), read_services)
        web = WebEntries.of(environment.label, settings.web_services)
        configs = EnvironmentConfigs(
            name=environment.label, kind=environment.kind, branch=commit.branch, settings=settings, machine=machine, web=web,
            read_services=read_services,
        )
        compose = VariableResolution(variables.values.get('compose', {}), configs).resolve()
        return ComposeDeploys().start(
            machine,
            name=environment.label,
            source_url=source.link(commit.sha),
            compose_file=settings.compose_file,
            compose_files=list(settings.compose_files),
            tuning=settings.tuning,
            variables=compose,
            secrets=frozenset(key for key in variables.secret_keys if key in compose),
            commit_sha=commit.sha,
            mode=Infrastructures.mode(infrastructure),
            placements=ServicePlacements.for_deploy(environment, machine),
            web=web,
            copy_from=copy_from,
            rebuild=rebuild,
            review=ReviewScript.settings() if environment.kind == EnvironmentKind.FEATURE else None,
            record={
                'environment': environment,
                'trigger': trigger,
                'started_by': user,
                'branch': commit.branch,
                'commit_message': commit.title[:500],
                'variables_digest': variables.digest,
                'copies_staging_data': copy_data,
            },
        )
