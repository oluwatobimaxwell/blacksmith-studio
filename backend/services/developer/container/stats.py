"""`ContainerStats` — what a container is using, at one moment."""

from __future__ import annotations

from dataclasses import asdict, dataclass
from typing import Any

__all__ = ['ContainerStats']


@dataclass(frozen=True)
class ContainerStats:
    #: Of what it may use: 100 is its whole CPU allowance.
    cpu_percent: float
    cpus: float
    memory_bytes: int
    memory_limit_bytes: int
    network_in_bytes: int
    network_out_bytes: int
    processes: int

    @classmethod
    def from_docker(cls, raw: dict[str, Any], *, cpus: float) -> 'ContainerStats':
        """From one reading of Docker's stats, which carries the reading
        before it, so the CPU used between the two can be worked out."""
        cpu = raw.get('cpu_stats') or {}
        before = raw.get('precpu_stats') or {}
        used = (cpu.get('cpu_usage') or {}).get('total_usage', 0) - (before.get('cpu_usage') or {}).get('total_usage', 0)
        elapsed = cpu.get('system_cpu_usage', 0) - before.get('system_cpu_usage', 0)
        cores = cpu.get('online_cpus') or 1
        measured = before.get('system_cpu_usage', 0) > 0 and used > 0 and elapsed > 0
        of_host = used / elapsed * cores if measured else 0.0
        allowance = cpus or cores

        memory = raw.get('memory_stats') or {}
        # The page cache is memory the kernel gives back when asked, so it
        # is not counted, as `docker stats` does not count it.
        cache = (memory.get('stats') or {}).get('inactive_file', 0)
        networks = (raw.get('networks') or {}).values()

        return cls(
            cpu_percent=round(min(of_host / allowance * 100, 100.0), 1),
            cpus=allowance,
            memory_bytes=max(memory.get('usage', 0) - cache, 0),
            memory_limit_bytes=memory.get('limit', 0),
            network_in_bytes=sum(one.get('rx_bytes', 0) for one in networks),
            network_out_bytes=sum(one.get('tx_bytes', 0) for one in networks),
            processes=(raw.get('pids_stats') or {}).get('current', 0),
        )

    def as_dict(self) -> dict[str, Any]:
        return asdict(self)
