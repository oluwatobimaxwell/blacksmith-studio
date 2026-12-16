"""`MachineFacts` — what this machine is and uses, from Docker and the host's kernel."""

from __future__ import annotations

import os
from pathlib import Path
from typing import Any

from services.machine_agent.agent import VERSION
from services.machine_agent.agent.public_address import PublicAddress
from services.machine_agent.agent.swarm import Swarm

__all__ = ['MachineFacts']


class MachineFacts:
    """The container shares the host's kernel, so `/proc` here is the host's load and memory; disk is read from the
    Docker data directory mounted in, which is where previews will take up room."""

    def __init__(self, docker: Any, docker_root: Path, proc: Path = Path('/proc'), address: PublicAddress | None = None) -> None:
        self._docker = docker
        self._docker_root = docker_root
        self._proc = proc
        self._address = address or PublicAddress()

    def facts(self) -> dict:
        info = self._docker.info()
        return {
            'os': info.get('OperatingSystem', ''),
            'kernel': info.get('KernelVersion', ''),
            'arch': info.get('Architecture', ''),
            'hostname': info.get('Name', ''),
            'docker': info.get('MachineVersion', ''),
            'cpus': info.get('NCPU', 0),
            'memory_bytes': info.get('MemTotal', 0),
            'agent': VERSION,
            # Where it is reached from the internet: its addresses point here.
            'public_ip': self._address.find(),
            # Its place in its infrastructure's swarm, once in one.
            'swarm_node_id': Swarm.parse(info)['node_id'],
            'swarm_state': Swarm.parse(info)['state'],
        }

    def usage(self) -> dict:
        usage: dict[str, Any] = {}
        load = self._read(self._proc / 'loadavg')
        if load:
            usage['load'] = float(load.split()[0])
        available = self._meminfo().get('MemAvailable')
        if available is not None:
            usage['memory_free_bytes'] = available * 1024
        if self._docker_root.exists():
            disk = os.statvfs(self._docker_root)
            usage['disk_free_bytes'] = disk.f_bavail * disk.f_frsize
            usage['disk_total_bytes'] = disk.f_blocks * disk.f_frsize
        try:
            usage['containers'] = int(self._docker.info().get('ContainersRunning', 0))
        except Exception:
            pass
        return usage

    def _meminfo(self) -> dict[str, int]:
        found = {}
        for line in self._read(self._proc / 'meminfo').splitlines():
            name, _, rest = line.partition(':')
            number = rest.split()[0] if rest.split() else ''
            if number.isdigit():
                found[name] = int(number)
        return found

    @staticmethod
    def _read(path: Path) -> str:
        try:
            return path.read_text()
        except OSError:
            return ''
