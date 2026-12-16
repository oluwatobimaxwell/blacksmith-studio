"""A branch's volumes started as a copy of staging's, before the branch starts: on one server through a helper
container, across a swarm node to node; staging's missing ones left empty, shared ones never copied."""

from __future__ import annotations

import tempfile
from pathlib import Path
from unittest import mock

from django.test import SimpleTestCase

from services.machine_agent.agent.deploy_failed import DeployFailed
from services.machine_agent.agent.staging_data_copy import StagingDataCopy
from services.machine_agent.agent.staging_volumes import StagingVolumes
from services.machine_agent.agent.__tests__.tests_deploys import ComposeDeployTestCase
from services.machine_agent.agent.__tests__.tests_service_move import FakeDocker, _spec

CONFIG = {
    'name': 'shop-feat',
    'services': {
        'db': {'volumes': [{'type': 'volume', 'source': 'data', 'target': '/var/lib/postgresql/data'}]},
        'web': {'volumes': [{'type': 'bind', 'source': '/srv', 'target': '/srv'}, {'type': 'volume', 'source': 'media', 'target': '/media'}]},
    },
    'volumes': {
        'data': {'name': 'shop-feat_data'},
        'media': {'name': 'shop-feat_media'},
        'certs': {'name': 'certs', 'external': True},
        'cache': {'name': 'everyone_cache'},
    },
}


class StagingVolumesTests(SimpleTestCase):
    def test_should_copy_each_volume_of_its_own_from_stagings_of_the_same_name_and_never_a_shared_one(self) -> None:
        copied, shared = StagingVolumes.of(CONFIG, 'shop')

        self.assertEqual([(each.source, each.target, each.services) for each in copied], [
            ('shop_data', 'shop-feat_data', ('db',)),
            ('shop_media', 'shop-feat_media', ('web',)),
        ])
        self.assertEqual(shared, ['certs', 'cache'])


class OnServerTests(SimpleTestCase):
    def _copy(self, *, existing: str = 'shop_data\nshop_media\n', said: str = '') -> tuple[list[list[str]], list[str]]:
        commands, log = [], []

        def run(args: list[str], seconds: int = 0) -> str:
            commands.append(args)
            if args[:2] == ['volume', 'ls']:
                return existing
            return said if args[0] == 'run' else ''

        StagingDataCopy('shop', CONFIG, log.append, run=run).on_server()
        return commands, log

    def test_should_copy_each_of_stagings_volumes_into_its_own_and_leave_one_it_lacks_empty(self) -> None:
        commands, log = self._copy(existing='shop_data\n')

        self.assertIn('shop-feat_data', commands[1])
        self.assertEqual([each[3:6] for each in commands if each[0] == 'run'], [['shop_data:/from:ro', '-v', 'shop-feat_data:/to']])
        self.assertIn('Staging has no media volume, so it starts empty.', log)
        self.assertIn('Not copied, as every environment shares them: certs, cache.', log)

    def test_should_fail_when_a_volume_will_not_fit_on_the_disk(self) -> None:
        with self.assertRaisesMessage(DeployFailed, "not enough disk on this server for staging's data: it needs 2048 MB, and 1024 MB are free"):
            self._copy(said=f'short {2048 * 1024} {1024 * 1024}')

    def test_should_fail_in_a_sentence_when_docker_does(self) -> None:
        def run(args: list[str], seconds: int = 0) -> str:
            if args[0] == 'run':
                raise RuntimeError('the copy failed')
            return 'shop_data\n'

        with self.assertRaisesMessage(DeployFailed, "Staging's data could not be copied"):
            StagingDataCopy('shop', CONFIG, lambda line: None, run=run).on_server()


class AcrossSwarmTests(SimpleTestCase):
    def test_should_copy_from_the_node_stagings_service_is_on_to_where_the_branchs_is_placed(self) -> None:
        docker = FakeDocker({'shop_db': _spec('n1', ('shop_data',))})
        copy = mock.Mock()

        def run(args: list[str]) -> str:
            return 'shop_db\n' if args[:2] == ['stack', 'services'] else docker(args)

        StagingDataCopy('shop', CONFIG, lambda line: None, run=run, copy=copy).across_swarm({'db': 'n3'}, 'main')

        copy.across.assert_called_once_with('shop_data', 'n1', 'shop-feat_data', 'n3')


class CopyStageTests(ComposeDeployTestCase):
    def test_should_copy_stagings_data_after_the_build_and_before_the_start(self) -> None:
        with tempfile.TemporaryDirectory() as folder, mock.patch.object(StagingDataCopy, 'on_server') as copied:
            sent, commands = self._run(Path(folder), {'compose.yml': 'services: {}'}, copy_from='shop-staging')

        stages = [each['stage'] for each in sent if each['type'] == 'deploy_stage']
        self.assertEqual(stages, ['download', 'build', 'build', 'copy', 'start'])
        copied.assert_called_once()
        self.assertEqual([each[0][-1] for each in commands[2:4]], ['stop', '--remove-orphans'])
