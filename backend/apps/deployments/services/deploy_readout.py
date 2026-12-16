"""`DeployReadout` — an environment's deploys, logs and server, in words, for the teammate's deployment tools.

Each answer is text the agent reads, never JSON. A secret variable's value is never in it.
"""

from __future__ import annotations

import time
from typing import Any

from apps.machines.enums import DeployMode, MachineState
from apps.machines.services import Infrastructures
from utils.uuid_text import UuidText

from apps.deployments.models import Deployment, DeployTarget
from apps.deployments.services.deploy_targets import DeployTargets
from apps.deployments.services.deployment_containers import DeploymentContainers
from apps.deployments.services.log_digest import LogDigest
from apps.deployments.services.runtime_logs import RuntimeLogs
from apps.deployments.services.target_deploys import TargetDeploys

__all__ = ['DeployReadout']

#: The newest deploys an overview lists.
RECENT = 5
#: Lines of a log answered at most, newest; the start of a long build is rarely where it failed.
LOG_LINES = 300
#: How long a read of the running services waits for their server to start sending, and how often it looks.
WAIT_SECONDS = 6.0
WAIT_STEP_SECONDS = 0.4


class DeployReadout:
    def __init__(self, project: Any) -> None:
        self._project = project

    def overview(self, target: DeployTarget) -> str:
        """How an environment deploys: its type and branch, where it deploys, its Compose file and web services, and
        its newest deploys, each with its id for `deploy_log`."""
        settings = DeployTargets.settings_of(target.setup, target)
        server = Infrastructures.node(target.infrastructure)
        lines = [
            f'{target.name}: {DeployTargets.describe(target)}.',
            f'Deploys to: {target.infrastructure.name if target.infrastructure else "nowhere picked yet"}'
            + (f', from {server.name} ({server.state}, {server.public_ip or "no public address"})' if server else ''),
            f'Compose file: {settings.compose_file}',
            'Web services: ' + (', '.join(f"{each['service']} on port {each.get('port') or 'its Compose file says'}" for each in settings.web_services) or 'none switched on'),
            '',
            'Newest deploys:',
        ]
        deploys = list(Deployment.objects.filter(environment__in=TargetDeploys(target).environments()).order_by('-created_at')[:RECENT])
        if not deploys:
            lines.append('None yet.')
        for each in deploys:
            failed = f' Why: {each.error}' if each.error else ''
            lines.append(f'- {each.pk}: {each.state}, {each.commit_sha[:7] or "no commit"} on {each.branch or "?"}, {each.created_at:%Y-%m-%d %H:%M} UTC.{failed}')
        return '\n'.join(lines)

    def deploy_log(self, deployment_id: str, digest: LogDigest | None = None) -> tuple[str, int]:
        """What the server printed while it built and started one deploy, made short: its last lines, repeats folded,
        narrowed as `digest` says."""
        found = self._deployment(deployment_id)
        if found is None:
            return 'No deploy of this project has that id. Read the deploy overview for the ids.', 404
        return f'Deploy {found.pk}: {found.state}.\n' + (digest or LogDigest(last=LOG_LINES)).text((found.log or '').splitlines()), 200

    def runtime_logs(self, target: DeployTarget, service: str = '', digest: LogDigest | None = None) -> tuple[str, int]:
        """What the running services of an environment print, the newest branch's for a feature environment, made
        short: newest last, repeats folded, narrowed as `digest` says. Asks their server to follow them, and waits a few
        seconds for the first lines rather than answering empty."""
        live = TargetDeploys(target).serving()
        if live is None:
            return f'Nothing of {target.name} is live yet, so nothing is running to read the logs of.', 409
        lines = self._waited_lines(live)
        if service:
            lines = [line for line in lines if self._printed_by(line, service)]
        if not lines:
            offline = live.machine is not None and live.machine.state != MachineState.ONLINE
            return ('Its server is offline, so no lines come from it now.' if offline else 'No lines yet: nothing printed in the last few seconds. Call this again shortly.'), 200
        return (digest or LogDigest(last=LOG_LINES)).text(lines), 200

    def server(self, target: DeployTarget) -> str:
        """The server an environment deploys from, its use, and the environment's containers on it."""
        machine = Infrastructures.node(target.infrastructure)
        if machine is None:
            return f'Nowhere is picked for {target.name} to deploy to yet.'
        facts, usage = machine.facts or {}, machine.usage or {}
        lines = [
            f'{machine.name}: {machine.state}, public address {machine.public_ip or "unknown"}, runner {facts.get("agent", "?")}',
            f'{facts.get("os", "?")}, {facts.get("cpus", "?")} CPUs, Docker {facts.get("docker", "?")}',
            f'Reachable from the web on 80 and 443: {"yes" if (machine.reach or {}).get("http") and (machine.reach or {}).get("https") else "no"}',
            f'Load {usage.get("load", "?")}, {usage.get("containers", "?")} containers running',
        ]
        if Infrastructures.mode(target.infrastructure) == DeployMode.SWARM:
            lines.append(
                f'{target.name} runs across the servers of {target.infrastructure.name} as a Swarm stack, deployed from this one. '
                "`run_on_server` runs on staging: give it `service` to run inside one of staging's services.",
            )
        live = TargetDeploys(target).serving()
        if live is not None:
            lines.append(f'\n{target.name}\'s containers:')
            lines += [f"- {each['service'] or each['name']}: {each['state']}{' (' + each['health'] + ')' if each['health'] else ''}" for each in DeploymentContainers.of(live)]
        return '\n'.join(lines)

    @staticmethod
    def _waited_lines(live: Deployment) -> list[str]:
        """Its kept lines; while there are none and its server is online, read again for a few seconds, as a first
        read only asks the server to start sending them."""
        lines = RuntimeLogs.read(live, 0)['lines']
        if live.machine is None or live.machine.state != MachineState.ONLINE:
            return lines
        deadline = time.monotonic() + WAIT_SECONDS
        while not lines and time.monotonic() < deadline:
            time.sleep(WAIT_STEP_SECONDS)
            lines = RuntimeLogs.read(live, 0)['lines']
        return lines

    @staticmethod
    def _printed_by(line: str, service: str) -> bool:
        """Whether Compose's line came from `service`: it starts with the container, `web-1  | …` or `shop-web-1  | …`."""
        container = LogDigest.container_of(line).rsplit('-', 1)[0]
        return container == service or container.endswith(f'-{service}')

    def _deployment(self, deployment_id: str) -> Deployment | None:
        if not UuidText.is_valid(deployment_id):
            return None
        return Deployment.objects.filter(pk=deployment_id, environment__project=self._project).first()
