"""`ComposeDeploys` — starting a deploy of a Compose project on a linked server."""

from __future__ import annotations

import json
import logging

from django.db import transaction

from apps.machines.enums import DeployMode, MachineState
from apps.machines.models import Machine
from apps.machines.services import AgentChannel, MachineAddresses
from apps.previews.services import PreviewError, PreviewSource
from services.machine_agent.agent.deploy_rules import DeployRules
from utils.secret_box import SecretBox

from apps.deployments.enums import DeploymentState
from apps.deployments.errors import DeployRefused
from apps.deployments.models import Deployment
from apps.deployments.services.deploy_events import DeployEvents
from apps.deployments.web_entry import WebEntry

__all__ = ['ComposeDeploys']

logger = logging.getLogger(__name__)

class ComposeDeploys:
    def start(
        self, machine: Machine, *, name: str, source_url: str, compose_file: str,
        variables: dict[str, str], secrets: frozenset[str] = frozenset(), commit_sha: str = '',
        web: list[WebEntry] | None = None, record: dict | None = None, mode: str = DeployMode.COMPOSE,
        placements: dict[str, str] | None = None, compose_files: list[str] | None = None, tuning: dict | None = None,
        copy_from: str = '', rebuild: bool = False, review: dict | None = None,
    ) -> Deployment:
        """Recorded as running and sent to the server's runner, which downloads the code from `source_url`, writes
        `variables` where Compose reads them, and runs `docker compose up`. `secrets` are the keys whose values the
        log must not show. Each of `web` is served at its own address on the server, over HTTPS. `record`
        is kept on the deployment as it is: its environment, who started it, and so on. In `swarm` mode the server is
        the manager of several, and runs it across them as a stack, with its images kept in a registry of its own and each
        service of `placements` pinned to the node given for it. `compose_files` are laid over `compose_file` in order,
        and `tuning` (replicas, resources, rolling updates, a health wait) over them all. `copy_from` names the project whose
        volumes its own start as a copy of, before it starts. With `rebuild` the runner builds its images from scratch, with no
        build cache and every base image pulled again. With `review`, the router puts the studio's snip script in the
        pages of each of `web` and lets the studio frame them."""
        for each in [compose_file, *(compose_files or [])]:
            self._check(machine, name, each)
        routes = [{**route, **({'review': review} if review else {})} for route in self._routes(machine, web)] if web else []
        deployment = Deployment(
            machine=machine, name=name, commit_sha=commit_sha, compose_file=compose_file,
            addresses=[{'service': route['service'], 'host': route['host']} for route in routes], **(record or {}),
        )
        instructions = {
            'id': str(deployment.pk),
            'name': name,
            'commit': commit_sha,
            'source_url': source_url,
            'compose_file': compose_file,
            **({'compose_files': compose_files} if compose_files else {}),
            **({'tuning': tuning} if tuning else {}),
            **({'copy_from': copy_from} if copy_from else {}),
            **({'rebuild': True} if rebuild else {}),
            'variables': variables,
            'masked': sorted(variables[key] for key in secrets if variables.get(key)),
            **({'web': routes} if routes else {}),
            'mode': mode,
            **({'registry': MachineAddresses.registry(machine), 'placements': placements or {}} if mode == DeployMode.SWARM else {}),
        }
        deployment.sealed_instructions = SecretBox.default().seal(json.dumps(instructions))
        deployment.save()
        # Once the record is committed: a runner answers about it at once, and a caller's refusal rolls it back unsent.
        transaction.on_commit(lambda: AgentChannel.send(machine.pk, {'type': 'machine.deploy', 'deploy': instructions}))
        DeployEvents.changed([deployment.pk])
        return deployment

    @classmethod
    def unfinished(cls, machine_id) -> list[dict]:
        """What a runner that has just connected may have missed: every deploy still running on its machine. One it
        already has, it leaves alone."""
        box = SecretBox.default()
        running = (
            Deployment.objects.filter(machine_id=machine_id, state=DeploymentState.RUNNING)
            .exclude(sealed_instructions='').select_related('environment__project').order_by('created_at')
        )
        return [cls._with_fresh_source(deployment, json.loads(box.open(deployment.sealed_instructions))) for deployment in running]

    @staticmethod
    def _with_fresh_source(deployment: Deployment, instructions: dict) -> dict:
        """GitHub's download link lasts minutes, and a runner may come back after longer: a fresh one where the
        project can give it, else the one kept."""
        if deployment.environment_id and deployment.commit_sha:
            try:
                instructions['source_url'] = PreviewSource(deployment.environment.project).link(deployment.commit_sha)
            except PreviewError:
                logger.warning('deployments: kept the old source link for deployment=%s', deployment.pk)
        return instructions

    @staticmethod
    def _routes(machine: Machine, web: list[WebEntry]) -> list[dict]:
        if not MachineAddresses.available():
            raise DeployRefused('Serving deploys at an address is not set up here.')
        if not all(DeployRules.address_label(entry.label) for entry in web):
            raise DeployRefused('An address can only hold lowercase letters, digits and dashes.')
        routes = [
            {'service': entry.service, 'port': entry.port, 'host': MachineAddresses.host(machine, entry.label)}
            for entry in web
        ]
        problem = DeployRules.routes_problem(routes)
        if problem:
            raise DeployRefused(problem)
        return routes

    @staticmethod
    def _check(machine: Machine, name: str, compose_file: str) -> None:
        if machine.state != MachineState.ONLINE:
            raise DeployRefused(f'{machine.name} is offline. Deploy again once it is back online.')
        problem = DeployRules.problem(name, compose_file)
        if problem:
            raise DeployRefused(problem)
