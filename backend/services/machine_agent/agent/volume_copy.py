"""`VolumeCopy` — a volume on one node of a swarm copied into a volume on another, or the same, through Swarm alone."""

from __future__ import annotations

import secrets
import time
from collections.abc import Callable

from services.machine_agent.agent.docker_cli import DockerCli
from services.machine_agent.agent.edge_router import MESH
from services.machine_agent.agent.service_specs import PINNED

__all__ = ['VolumeCopy']

#: Small, with `tar` and `nc`.
IMAGE = 'alpine:3'
PORT = 9000
#: How long a volume's copy may take.
COPY_SECONDS = 1800
POLL_SECONDS = 2.0


class VolumeCopy:
    """Two one-off jobs over the encrypted overlay: one on the node the volume is on sending it, one on the node it goes
    to emptying the volume there and receiving it. A job that fails, or a copy that takes too long, raises."""

    def __init__(self, run: Callable[[list[str]], str] = DockerCli.run, sleep: Callable[[float], None] = time.sleep) -> None:
        self._run = run
        self._sleep = sleep

    def across(self, source: str, source_node: str, target: str, target_node: str) -> None:
        tag = secrets.token_hex(3)
        receiver, sender = f'blacksmith-copy-{tag}-in', f'blacksmith-copy-{tag}-out'
        try:
            self._job(receiver, target_node, target, f'find /data -mindepth 1 -delete; nc -l -p {PORT} | tar x -C /data')
            self._job(sender, source_node, source, (
                f'for i in $(seq 60); do tar c -C /data . | nc {receiver} {PORT} && exit 0; sleep 2; done; exit 1'
            ))
            self._finished([sender, receiver])
        finally:
            self._run(['service', 'rm', receiver, sender])

    def _job(self, name: str, node: str, volume: str, script: str) -> None:
        self._run([
            'service', 'create', '--detach', '--quiet', '--name', name, '--mode', 'replicated-job',
            '--restart-condition', 'none', '--constraint', f'{PINNED}{node}', '--network', MESH,
            '--mount', f'type=volume,source={volume},target=/data', IMAGE, 'sh', '-c', script,
        ])

    def _finished(self, jobs: list[str]) -> None:
        deadline = time.monotonic() + COPY_SECONDS
        while time.monotonic() < deadline:
            states = [self._run(['service', 'ps', '--format', '{{.CurrentState}}', job]).split() for job in jobs]
            if any(state and state[0] in ('Failed', 'Rejected') for state in states):
                raise RuntimeError('a copy job failed')
            if all(state and state[0] == 'Complete' for state in states):
                return
            self._sleep(POLL_SECONDS)
        raise RuntimeError('a copy took too long')
