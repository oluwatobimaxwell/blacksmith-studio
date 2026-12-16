"""A server's disk: surveyed and cleaned through its runner, each volume named for its environment, and only what was
surveyed offered for removal."""

from __future__ import annotations

from unittest import mock

from rest_framework.test import APITestCase

from apps.organizations.__tests__.factories import make_academy, make_user

from apps.machines.enums import MachineState
from apps.machines.models import Machine
from apps.machines.services import MachineDisk, MachineLinks

BUS = 'apps.machines.services.machine_events.RealtimeBus'
SEND = 'apps.machines.services.machine_disk.AgentChannel.send'
SURVEY = {
    'images': {'count': 4, 'size_bytes': 900, 'unused_count': 2, 'reclaimable_bytes': 400},
    'build_cache': {'size_bytes': 300, 'reclaimable_bytes': 300},
    'containers': {'stopped_count': 1, 'reclaimable_bytes': 10},
    'volumes': [
        {'name': 'small_db', 'size_bytes': 5, 'project': '', 'created_at': ''},
        {'name': 'shop_db', 'size_bytes': 800, 'project': 'gone-env', 'created_at': '2026-11-01'},
    ],
}


class MachineDiskTests(APITestCase):
    def setUp(self) -> None:
        self.owner = make_user()
        self.org = make_academy(owner=self.owner)
        self.machine, _ = MachineLinks().link(organization=self.org, user=self.owner, name='Box')
        Machine.objects.filter(pk=self.machine.pk).update(state=MachineState.ONLINE)
        self.machine.refresh_from_db()
        for target in (BUS, SEND):
            patcher = mock.patch(target)
            setattr(self, 'bus' if target == BUS else 'send', patcher.start())
            self.addCleanup(patcher.stop)
        self.client.force_authenticate(self.owner)
        self.url = f'/api/organizations/{self.org.pk}/machines/{self.machine.pk}/disk/'

    def asked(self) -> dict:
        return self.send.call_args.args[1]['message']

    def test_should_ask_the_runner_and_keep_its_survey_largest_volume_first(self) -> None:
        response = self.client.post(f'{self.url}survey/')

        self.assertEqual((response.status_code, response.data['working']), (202, 'surveying'))
        request = self.asked()
        self.assertEqual(request['type'], 'disk_survey')
        MachineDisk.surveyed(self.machine.pk, {'type': 'disk_surveyed', 'id': request['id'], 'survey': SURVEY})

        disk = self.client.get(self.url).data
        self.assertEqual(disk['working'], '')
        self.assertEqual([volume['name'] for volume in disk['survey']['volumes']], ['shop_db', 'small_db'])
        self.assertEqual(disk['survey']['images']['reclaimable_bytes'], 400)
        self.bus.machine_disk.publish.assert_called()
        self.bus.infrastructure.publish.assert_not_called()

    def test_should_let_go_of_an_answer_to_an_older_ask(self) -> None:
        self.client.post(f'{self.url}survey/')

        MachineDisk.surveyed(self.machine.pk, {'type': 'disk_surveyed', 'id': 'an-older-one', 'survey': SURVEY})

        self.assertEqual(self.client.get(self.url).data['working'], 'surveying')

    def test_should_refuse_while_offline_while_busy_and_with_nothing_chosen(self) -> None:
        self.client.post(f'{self.url}survey/')
        busy = self.client.post(f'{self.url}survey/')
        MachineDisk.failed(self.machine.pk, {'id': self.asked()['id'], 'reason': 'Docker took too long to answer.'})
        nothing = self.client.post(f'{self.url}clean/', {}, format='json')
        Machine.objects.filter(pk=self.machine.pk).update(state=MachineState.OFFLINE)
        offline = self.client.post(f'{self.url}survey/')

        self.assertEqual([busy.status_code, nothing.status_code, offline.status_code], [400, 400, 400])
        self.assertIn('already working', busy.data['detail'])
        self.assertEqual(self.client.get(self.url).data['error'], 'Docker took too long to answer.')

    def test_should_remove_only_volumes_its_last_survey_listed_and_keep_the_disk_it_left(self) -> None:
        self.client.post(f'{self.url}survey/')
        MachineDisk.surveyed(self.machine.pk, {'id': self.asked()['id'], 'survey': SURVEY})

        unknown = self.client.post(f'{self.url}clean/', {'volumes': ['live_db']}, format='json')
        cleaning = self.client.post(f'{self.url}clean/', {'images': True, 'volumes': ['shop_db']}, format='json')
        request = self.asked()
        left = {**SURVEY, 'volumes': [SURVEY['volumes'][0]]}
        MachineDisk.cleaned(self.machine.pk, {'id': request['id'], 'result': {
            'freed': {'images': 400, 'volumes': 800}, 'freed_bytes': 1200, 'removed_volumes': ['shop_db'], 'failed': [], 'survey': left,
        }})

        self.assertEqual(unknown.status_code, 400)
        self.assertEqual(cleaning.status_code, 202)
        self.assertEqual({key: request[key] for key in ('type', 'images', 'volumes')}, {'type': 'disk_clean', 'images': True, 'volumes': ['shop_db']})
        disk = self.client.get(self.url).data
        self.assertEqual((disk['result']['freed_bytes'], disk['working']), (1200, ''))
        self.assertEqual([volume['name'] for volume in disk['survey']['volumes']], ['small_db'])
        self.assertNotIn('survey', disk['result'])
