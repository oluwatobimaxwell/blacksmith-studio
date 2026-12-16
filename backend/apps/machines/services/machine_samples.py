"""`MachineSamples` — how busy a machine has been: one reading a minute from its reports, and the graph of a span."""

from __future__ import annotations

from datetime import datetime, timedelta
from typing import Any

from django.utils import timezone

from apps.machines.models import Machine, MachineSample
from apps.machines.services.machine_events import MachineEvents

__all__ = ['MachineSamples']

#: The spans a graph shows, each with the width of one point on it.
SPANS = {
    '1h': (timedelta(hours=1), timedelta(minutes=1)),
    '24h': (timedelta(hours=24), timedelta(minutes=15)),
    '7d': (timedelta(days=7), timedelta(hours=2)),
}
EVERY = timedelta(seconds=55)
KEPT_FOR = timedelta(days=7, hours=1)
SERIES = ('cpu', 'memory', 'disk', 'containers')


class MachineSamples:
    @classmethod
    def record(cls, machine_id: Any) -> None:
        """Its latest reading kept, unless one was kept under a minute ago."""
        now = timezone.now()
        if MachineSample.objects.filter(machine_id=machine_id, taken_at__gt=now - EVERY).exists():
            return
        machine = Machine.objects.filter(pk=machine_id).only('organization_id', 'facts', 'usage').first()
        if machine is None or not machine.usage:
            return
        MachineSample.objects.create(machine_id=machine_id, taken_at=now, **cls.shares(machine.facts, machine.usage))
        MachineEvents.sampled(machine)

    @staticmethod
    def shares(facts: dict, usage: dict) -> dict:
        """CPU, memory and disk as shares out of 100, and its containers; None for what it did not say."""
        cpus, memory = facts.get('cpus'), facts.get('memory_bytes')
        load, memory_free = usage.get('load'), usage.get('memory_free_bytes')
        disk_total, disk_free = usage.get('disk_total_bytes'), usage.get('disk_free_bytes')
        return {
            'cpu': min(100.0, load / cpus * 100) if load is not None and cpus else None,
            'memory': (memory - memory_free) / memory * 100 if memory_free is not None and memory else None,
            'disk': (disk_total - disk_free) / disk_total * 100 if disk_free is not None and disk_total else None,
            'containers': usage.get('containers'),
        }

    @staticmethod
    def graph(machine: Machine, span: str) -> list[dict]:
        """A point each step across the span, oldest first: each the average of the readings in it, None where it
        was not heard from."""
        length, step = SPANS[span]
        end = timezone.now()
        start = end - length
        rows = MachineSample.objects.filter(machine=machine, taken_at__gte=start).values_list('taken_at', *SERIES)
        buckets: dict[int, list[tuple]] = {}
        for taken_at, *values in rows:
            buckets.setdefault(int((taken_at - start) / step), []).append(values)
        return [MachineSamples._point(start + step * index, buckets.get(index, [])) for index in range(int(length / step))]

    @staticmethod
    def _point(at: datetime, readings: list[tuple]) -> dict:
        point: dict[str, Any] = {'at': at}
        for position, name in enumerate(SERIES):
            values = [reading[position] for reading in readings if reading[position] is not None]
            point[name] = round(sum(values) / len(values), 1) if values else None
        return point

    @staticmethod
    def prune() -> int:
        """Readings past a week gone. How many."""
        deleted, _ = MachineSample.objects.filter(taken_at__lt=timezone.now() - KEPT_FOR).delete()
        return deleted
