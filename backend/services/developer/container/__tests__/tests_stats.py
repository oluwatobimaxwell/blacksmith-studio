"""What a container is using, read from Docker's own numbers."""

from __future__ import annotations

from unittest.mock import patch

from django.test import SimpleTestCase

from services.developer.container.launcher_engine import LauncherEngine
from services.developer.container.handle import ContainerHandle
from services.developer.container.stats import ContainerStats

GIB = 1024 ** 3

RAW = {
    'cpu_stats': {'cpu_usage': {'total_usage': 3_000_000_000}, 'system_cpu_usage': 20_000_000_000, 'online_cpus': 8},
    'precpu_stats': {'cpu_usage': {'total_usage': 2_000_000_000}, 'system_cpu_usage': 16_000_000_000},
    'memory_stats': {'usage': 2 * GIB, 'limit': 4 * GIB, 'stats': {'inactive_file': GIB // 2}},
    'networks': {'eth0': {'rx_bytes': 1000, 'tx_bytes': 200}, 'eth1': {'rx_bytes': 24, 'tx_bytes': 6}},
    'pids_stats': {'current': 17},
}


class FromDockerTests(SimpleTestCase):
    def test_should_read_cpu_against_its_allowance(self) -> None:
        # A second of CPU over half a second of the host's eight cores is two
        # cores busy, which is all of a two-CPU allowance.
        stats = ContainerStats.from_docker(RAW, cpus=2)

        self.assertEqual(stats.cpu_percent, 100.0)

    def test_should_read_cpu_against_the_hosts_cores_without_an_allowance(self) -> None:
        stats = ContainerStats.from_docker(RAW, cpus=0)

        self.assertEqual((stats.cpu_percent, stats.cpus), (25.0, 8))

    def test_should_leave_the_page_cache_out_of_memory(self) -> None:
        stats = ContainerStats.from_docker(RAW, cpus=2)

        self.assertEqual((stats.memory_bytes, stats.memory_limit_bytes), (GIB + GIB // 2, 4 * GIB))

    def test_should_add_up_every_network(self) -> None:
        stats = ContainerStats.from_docker(RAW, cpus=2)

        self.assertEqual((stats.network_in_bytes, stats.network_out_bytes, stats.processes), (1024, 206, 17))

    def test_should_read_nothing_used_from_a_first_reading(self) -> None:
        """Docker's first reading has no reading before it to measure from."""
        stats = ContainerStats.from_docker({'cpu_stats': RAW['cpu_stats']}, cpus=2)

        self.assertEqual((stats.cpu_percent, stats.memory_bytes, stats.processes), (0.0, 0, 0))


class LauncherStatsTests(SimpleTestCase):
    def test_should_read_what_the_launcher_answers(self) -> None:
        engine = LauncherEngine(url='http://launcher', token='t')

        with patch.object(engine, '_get', return_value={'ok': True, 'stats': RAW, 'cpus': 2}) as get:
            stats = engine.stats(ContainerHandle(id='c1', name='bsx-1'))

        get.assert_called_once_with('/containers/c1/stats')
        self.assertEqual(stats.cpu_percent, 100.0)
