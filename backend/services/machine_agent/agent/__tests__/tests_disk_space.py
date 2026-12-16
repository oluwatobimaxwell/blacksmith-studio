"""The server's disk: what Docker takes up and what could go, and freeing only what a person chose."""

from __future__ import annotations

import asyncio
from unittest import mock

from django.test import SimpleTestCase

from services.machine_agent.agent.disk_cleanup import DiskCleanup
from services.machine_agent.agent.disk_space import DiskSpace
from services.machine_agent.agent.disk_survey import DiskSurvey
from services.machine_agent.agent.outbox import Outbox

DF = {
    'Images': [
        {'Id': 'a', 'Size': 500, 'SharedSize': 100, 'Containers': 1},
        {'Id': 'b', 'Size': 300, 'SharedSize': 100, 'Containers': 0},
    ],
    'BuildCache': [{'Size': 40, 'InUse': False, 'Shared': False}, {'Size': 60, 'InUse': True, 'Shared': False}],
    'Containers': [{'State': 'running', 'SizeRw': 5}, {'State': 'exited', 'SizeRw': 7}],
    'Volumes': [
        {'Name': 'shop_db', 'Labels': {'com.docker.compose.project': 'shop-feat-x'}, 'UsageData': {'Size': 900, 'RefCount': 0}, 'CreatedAt': '2026-11-01'},
        {'Name': 'live_db', 'Labels': {}, 'UsageData': {'Size': 800, 'RefCount': 1}},
        {'Name': 'blacksmith-registry', 'Labels': {}, 'UsageData': {'Size': 700, 'RefCount': 0}},
    ],
}


def docker(df: dict = DF) -> mock.Mock:
    client = mock.Mock()
    client.api.df.return_value = df
    client.containers.prune.return_value = {'SpaceReclaimed': 7}
    client.images.prune.return_value = {'SpaceReclaimed': 200}
    client.api.prune_builds.return_value = {'SpaceReclaimed': 40}
    return client


class DiskSurveyTests(SimpleTestCase):
    def test_should_say_what_could_go_and_list_each_unused_volume_but_its_own(self) -> None:
        survey = DiskSurvey(docker()).survey()

        self.assertEqual(survey['images'], {'count': 2, 'size_bytes': 800, 'unused_count': 1, 'reclaimable_bytes': 200})
        self.assertEqual(survey['build_cache'], {'size_bytes': 100, 'reclaimable_bytes': 40})
        self.assertEqual(survey['containers'], {'stopped_count': 1, 'reclaimable_bytes': 7})
        self.assertEqual(survey['volumes'], [{'name': 'shop_db', 'size_bytes': 900, 'project': 'shop-feat-x', 'created_at': '2026-11-01'}])


class DiskCleanupTests(SimpleTestCase):
    def test_should_free_only_what_was_chosen(self) -> None:
        client = docker()

        result = DiskCleanup(client).clean(images=True, build_cache=True)

        client.containers.prune.assert_not_called()
        client.images.prune.assert_called_once_with(filters={'dangling': False})
        self.assertEqual(result['freed'], {'images': 200, 'build_cache': 40})
        self.assertEqual(result['freed_bytes'], 240)

    def test_should_remove_a_named_volume_only_while_unused_and_never_its_own(self) -> None:
        client = docker()

        result = DiskCleanup(client).clean(volumes=['shop_db', 'live_db', 'blacksmith-registry'])

        client.volumes.get.assert_called_once_with('shop_db')
        client.volumes.get.return_value.remove.assert_called_once()
        self.assertEqual(result['removed_volumes'], ['shop_db'])
        self.assertEqual(client.api.df.call_count, 2, 'once to check the volumes, once for the disk it left')
        self.assertIn('volumes', result['survey'])
        self.assertEqual(result['freed']['volumes'], 900)
        self.assertEqual([each['name'] for each in result['failed']], ['live_db', 'blacksmith-registry'])


class DiskSpaceTests(SimpleTestCase):
    def test_should_answer_through_the_outbox_one_at_a_time(self) -> None:
        async def scenario() -> list[dict]:
            outbox = Outbox()
            space = DiskSpace(docker(), outbox)
            space.handle({'type': 'disk_survey', 'id': 's1'})
            space.handle({'type': 'disk_clean', 'id': 'c1', 'images': True})
            first = await asyncio.wait_for(outbox.take(), 2)
            second = await asyncio.wait_for(outbox.take(), 2)
            return [first, second]

        busy, surveyed = asyncio.run(scenario())

        self.assertEqual(busy, {'type': 'disk_failed', 'id': 'c1', 'reason': 'The server is already working on its disk.'})
        self.assertEqual((surveyed['type'], surveyed['id']), ('disk_surveyed', 's1'))
