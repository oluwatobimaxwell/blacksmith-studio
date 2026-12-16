"""How an app finds its environment's database and cache."""

from __future__ import annotations

from types import SimpleNamespace
from unittest import mock

from django.test import SimpleTestCase

from services.preview_host.server.environments import Addons
from services.preview_host.server.naming import Labels, Names


def container(name: str, networks: dict[str, str]) -> SimpleNamespace:
    return SimpleNamespace(
        name=name,
        attrs={'NetworkSettings': {'Networks': {net: {'IPAddress': ip} for net, ip in networks.items()}}},
    )


class AddonHostsTests(SimpleTestCase):
    def test_should_give_each_running_addon_its_address_on_the_environment_network(self) -> None:
        names = Names('abc123')
        client = mock.Mock()
        client.containers.list.return_value = [
            container(names.addon('postgres'), {names.network: '172.26.0.3', 'bridge': '172.17.0.9'}),
            container(names.addon('redis'), {names.network: '172.26.0.4'}),
            container('pv-abc123-unattached', {'bridge': '172.17.0.5'}),
        ]

        hosts = Addons(client).hosts(names)

        self.assertEqual(hosts, {names.addon('postgres'): '172.26.0.3', names.addon('redis'): '172.26.0.4'})
        client.containers.list.assert_called_once_with(filters=Labels.owned(ref='abc123', role=Labels.ADDON))
