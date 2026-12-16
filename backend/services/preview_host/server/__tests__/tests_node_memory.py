"""Room on the node for another preview's app containers."""

from __future__ import annotations

from types import SimpleNamespace
from unittest import mock

from django.test import SimpleTestCase

from services.preview_host.server.daemon import MIB, NodeMemory
from services.preview_host.server.naming import Labels


def container(ref: str, role: str, memory_mb: int) -> SimpleNamespace:
    return SimpleNamespace(
        labels={Labels.REF: ref, Labels.ROLE: role},
        attrs={'HostConfig': {'Memory': memory_mb * MIB}},
    )


class NodeMemoryTests(SimpleTestCase):
    def memory(self, *running: SimpleNamespace) -> NodeMemory:
        client = mock.Mock()
        client.info.return_value = {'MemTotal': 4096 * MIB}
        client.containers.list.return_value = list(running)
        return NodeMemory(client)

    @mock.patch('services.preview_host.server.daemon.node_memory.config', memory_budget_mb=0, memory_reserved_mb=1024)
    def test_should_refuse_a_release_the_node_has_no_room_for(self, _config) -> None:
        memory = self.memory(container('a', Labels.APP, 2048), container('a', Labels.ADDON, 512))

        self.assertTrue(memory.fits('b', 512))
        self.assertFalse(memory.fits('b', 513))

    @mock.patch('services.preview_host.server.daemon.node_memory.config', memory_budget_mb=0, memory_reserved_mb=1024)
    def test_should_not_count_the_app_containers_a_new_release_replaces(self, _config) -> None:
        memory = self.memory(container('a', Labels.APP, 2048), container('a', Labels.ADDON, 512))

        self.assertTrue(memory.fits('a', 2048))

    @mock.patch('services.preview_host.server.daemon.node_memory.config', memory_budget_mb=1000, memory_reserved_mb=0)
    def test_should_prefer_a_budget_set_by_hand(self, _config) -> None:
        self.assertFalse(self.memory(container('b', Labels.APP, 500)).fits('a', 501))

    @mock.patch('services.preview_host.server.daemon.node_memory.config', memory_budget_mb=100, memory_reserved_mb=0)
    def test_should_let_a_release_try_on_an_empty_node(self, _config) -> None:
        self.assertTrue(self.memory().fits('a', 4096))
