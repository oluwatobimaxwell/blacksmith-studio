"""`ServerHealth` — how one server stands, from what its runner last reported: online or not, its runner, disk, memory
and load, and its containers, with what is wrong said plainly. Read only: nothing is run on the server."""

from __future__ import annotations

from datetime import timedelta

from django.utils import timezone

from apps.machines.enums import MachineState
from apps.machines.models import Machine
from apps.machines.services import AgentVersion, MachineSamples
from utils.plural import plural

__all__ = ['ServerHealth']

#: More of the disk or of memory used than this share of 100 is a problem.
FULL = 90
#: A report older than this is stale.
STALE = timedelta(minutes=10)
GB = 1024 ** 3


class ServerHealth:
    def __init__(self, machine: Machine, kinds: list[str]) -> None:
        self._machine = machine
        self._kinds = kinds

    def problems(self) -> list[str]:
        machine, usage = self._machine, self._machine.usage or {}
        found = []
        if machine.state != MachineState.ONLINE:
            found.append('offline: its runner is not connected' if machine.state == MachineState.OFFLINE else 'never connected: the link command was not run on it')
        elif machine.last_seen_at and timezone.now() - machine.last_seen_at > STALE:
            found.append('has not reported for over ten minutes')
        if AgentVersion.is_outdated(machine):
            found.append('runs an older runner: update it under Machines')
        shares = MachineSamples.shares(machine.facts or {}, usage)
        if shares['disk'] is not None and shares['disk'] > FULL:
            found.append(f'disk almost full: {self._disk(usage)}')
        if shares['memory'] is not None and shares['memory'] > FULL:
            found.append(f"memory almost used up: {usage['memory_free_bytes'] / GB:.1f} GB free")
        reach = machine.reach or {}
        if machine.state == MachineState.ONLINE and reach and not (reach.get('http') and reach.get('https')):
            found.append('not reachable from the web on ports 80 and 443: open them in its firewall')
        unwell = [each for each in machine.containers or [] if each.get('state') in ('restarting', 'exited', 'dead') or each.get('health') == 'unhealthy']
        if unwell:
            names = ', '.join(f"{each.get('service') or each.get('name')} ({each.get('health') or each.get('state')})" for each in unwell[:8])
            found.append(f"{plural(len(unwell), 'container')} not running well: {names}")
        return found

    def words(self) -> str:
        machine, facts, usage = self._machine, self._machine.facts or {}, self._machine.usage or {}
        disk = self._disk(usage) or 'unknown'
        lines = [
            f'{machine.name} (runs {", ".join(self._kinds)}): {machine.state}, runner {facts.get("agent", "?")}',
            f'  {facts.get("cpus", "?")} CPUs, load {usage.get("load", "?")}, disk {disk}, {usage.get("containers", "?")} containers running',
        ]
        problems = self.problems()
        lines += [f'  problem: {each}' for each in problems] or ['  no problems seen']
        return '\n'.join(lines)

    @staticmethod
    def _disk(usage: dict) -> str:
        free, total = usage.get('disk_free_bytes'), usage.get('disk_total_bytes')
        return f'{free / GB:.1f} GB free of {total / GB:.0f} GB' if free is not None and total else ''
