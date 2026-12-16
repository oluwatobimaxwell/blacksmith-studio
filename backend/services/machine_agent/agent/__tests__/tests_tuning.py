"""What a deploy target sets over a project's Compose files: more files, replicas, resources, rolling updates and a
health wait."""

from __future__ import annotations

import tempfile
from pathlib import Path

from django.test import SimpleTestCase

from services.machine_agent.agent.taken_ports import TakenPorts
from services.machine_agent.agent.tuning_override import TuningOverride
from services.machine_agent.agent.__tests__.tests_deploys import ComposeDeployTestCase

TUNING = {
    'replicas': {'web': 3},
    'resources': {'web': {'cpus': 1.5, 'memory_mb': 512, 'memory_mb_reserved': 256}},
    'rolling_update': {'parallelism': 1, 'delay_seconds': 10, 'rollback': True},
}


class TuningOverrideTests(SimpleTestCase):
    def test_should_run_a_service_several_times_without_its_one_name(self) -> None:
        with tempfile.TemporaryDirectory() as folder:
            override = TuningOverride(Path(folder) / 'tuning.yml', TUNING)
            override.files(['web', 'db'])
            text = override.path.read_text()

        self.assertIn('container_name: !reset null', text)
        self.assertIn('"replicas": 3', text)
        self.assertIn('"limits": {"cpus": "1.5", "memory": "512M"}, "reservations": {"memory": "256M"}', text)
        self.assertEqual(text.count('"failure_action": "rollback"'), 2)

    def test_should_replace_the_ports_a_service_opens_on_the_server_or_open_none(self) -> None:
        ports = {'web': [{'published': 8010, 'target': 8000}], 'relay': []}
        with tempfile.TemporaryDirectory() as folder:
            override = TuningOverride(Path(folder) / 'tuning.yml', {'ports': ports})
            override.files(['web', 'relay'])
            text = override.path.read_text()

        self.assertEqual(text, 'services:\n  "web":\n    ports: !override ["8010:8000"]\n  "relay":\n    ports: !reset []\n')
        self.assertEqual(override.services, ['web', 'relay'])

    def test_should_name_the_services_it_sets_and_keep_no_file_when_it_sets_none(self) -> None:
        with tempfile.TemporaryDirectory() as folder:
            override = TuningOverride(Path(folder) / 'tuning.yml', {'health_wait_seconds': 60})

            self.assertEqual((override.files(['web']), override.wait_seconds), ([], 60))
        self.assertEqual(TuningOverride(Path('/x'), TUNING).services, ['web', 'web'])

    def test_should_refuse_several_of_a_service_publishing_a_port_on_one_server(self) -> None:
        config = {'services': {'web': {'deploy': {'replicas': 3}, 'ports': [{'target': 80, 'published': '8080'}]}}}

        self.assertIn('publishes port 8080', TuningOverride.published_problem(config))
        self.assertEqual(TuningOverride.published_problem({'services': {'web': {'deploy': {'replicas': 3}}}}), '')


class TakenPortsTests(SimpleTestCase):
    def test_should_name_the_other_projects_container_holding_a_port_it_would_open(self) -> None:
        output = (
            'shop-prod\tshop-prod-relay-1\t0.0.0.0:8001->8001/tcp, :::8001->8001/tcp\n'
            'shop\tshop-relay-1\t0.0.0.0:8002->8001/tcp\n'
            '\tblacksmith-router\t0.0.0.0:80->80/tcp\n'
        )
        taken = TakenPorts.parse(output, 'shop')
        config = {'services': {'relay': {'ports': [{'target': 8001, 'published': '8001'}]}, 'db': {}}}

        self.assertEqual(taken, {8001: 'shop-prod-relay-1', 80: 'blacksmith-router'})
        self.assertIn('Port 8001 on this server is already open for shop-prod-relay-1, so relay', TakenPorts.problem(TakenPorts.published(config), taken))
        self.assertEqual(TakenPorts.problem([('relay', 8011)], taken), '')


class TunedDeployTests(ComposeDeployTestCase):
    """A deploy with its target's settings: the same run as any other, with them laid over."""

    def test_should_lay_its_files_and_tuning_over_the_compose_file_and_wait_for_health(self) -> None:
        files = {'compose.yml': 'services: {}', 'compose.prod.yml': 'services: {}'}
        with tempfile.TemporaryDirectory() as folder:
            sent, commands = self._run(
                Path(folder), files, compose_files=['compose.prod.yml'],
                tuning={'replicas': {'web': 2}, 'health_wait_seconds': 120},
            )
            up = commands[-1][0]
            named = [up[index + 1] for index, part in enumerate(up) if part == '-f']

        source = Path(folder) / 'shop' / 'releases' / 'd1'
        self.assertEqual(named[:2], [str(source / 'compose.yml'), str(source / 'compose.prod.yml')])
        self.assertEqual(named[-1], str(Path(folder) / 'shop' / 'blacksmith.tuning.yml'))
        self.assertEqual(up[-3:], ('--wait', '--wait-timeout', '120'))
        self.assertTrue(sent[-1]['ok'])

    def test_should_refuse_a_service_the_compose_files_do_not_have(self) -> None:
        with tempfile.TemporaryDirectory() as folder:
            sent, _ = self._run(Path(folder), {'compose.yml': 'services: {}'}, tuning={'replicas': {'api': 2}})

        self.assertEqual(sent[-1]['error'], 'There is no service called api in compose.yml.')

    def test_should_say_when_a_file_it_lays_over_is_not_in_the_commit(self) -> None:
        with tempfile.TemporaryDirectory() as folder:
            sent, _ = self._run(Path(folder), {'compose.yml': 'services: {}'}, compose_files=['compose.prod.yml'])

        self.assertEqual(sent[-1]['error'], 'There is no compose.prod.yml in this commit.')
