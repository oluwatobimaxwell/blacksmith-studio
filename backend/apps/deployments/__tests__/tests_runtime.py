"""The deploy being served as it runs: its containers, and its logs followed on its server while somebody reads them."""

from __future__ import annotations

from unittest import mock

from django.core.cache import cache
from django.test import override_settings
from rest_framework.test import APITestCase

from apps.machines.enums import MachineState
from apps.machines.models import Machine
from apps.previews.__tests__._factories import seed_starter_project

from apps.deployments.enums import DeploymentState
from apps.deployments.models import Deployment
from apps.deployments.services import Environments, RuntimeEvents, RuntimeLogs
from apps.deployments.__tests__._fake_redis import FakeRedis
from apps.deployments.__tests__.tests_environments import _online_machine, _variable

LOCAL_CACHE = override_settings(CACHES={'default': {'BACKEND': 'django.core.cache.backends.locmem.LocMemCache', 'LOCATION': 'runtime'}})
SENT = 'apps.machines.services.agent_channel.get_channel_layer'


@LOCAL_CACHE
class RuntimeApiTests(APITestCase):
    def setUp(self) -> None:
        cache.clear()
        self.project = seed_starter_project()
        self.client.force_authenticate(self.project.user)
        self.machine = _online_machine(self.project)
        self.staging = Environments.staging(self.project)
        self.live = self._deploy(DeploymentState.SUCCEEDED)
        self.layer = mock.Mock(group_send=mock.AsyncMock())
        patcher = mock.patch(SENT, return_value=self.layer)
        patcher.start()
        self.addCleanup(patcher.stop)
        redis = mock.patch('apps.deployments.services.runtime_logs.redis_client', return_value=FakeRedis())
        redis.start()
        self.addCleanup(redis.stop)

    def _deploy(self, state: str) -> Deployment:
        return Deployment.objects.create(
            machine=self.machine, environment=self.staging, name=self.staging.label, compose_file='compose.yml', state=state,
        )

    def url(self, deployment: Deployment, after: int = 0) -> str:
        return f'/api/deployments/{self.project.pk}/deployments/{deployment.pk}/runtime/?after={after}'

    def test_should_ask_its_server_to_follow_once_with_the_secrets_to_mask(self) -> None:
        _variable(self.project, 'API_KEY', 'sk-123456', environment=self.staging, is_secret=True)

        first = self.client.get(self.url(self.live))
        self.client.get(self.url(self.live))

        self.assertEqual((first.status_code, first.data['lines'], first.data['cursor']), (200, [], 0))
        self.layer.group_send.assert_awaited_once()
        follow = self.layer.group_send.await_args.args[1]['follow']
        self.assertEqual((follow['name'], follow['masked']), (self.staging.label, ['sk-123456']))

    def test_should_give_the_lines_after_the_ones_already_read(self) -> None:
        self.client.get(self.url(self.live))
        RuntimeLogs.receive(self.machine.pk, {'id': str(self.live.pk), 'lines': ['web-1 | up', 'web-1 | GET /']})
        RuntimeLogs.receive(self.machine.pk, {'id': str(self.live.pk), 'lines': ['web-1 | GET /about']})

        everything = self.client.get(self.url(self.live)).data
        newer = self.client.get(self.url(self.live, after=2)).data

        self.assertEqual((everything['lines'], everything['cursor']), (['web-1 | up', 'web-1 | GET /', 'web-1 | GET /about'], 3))
        self.assertEqual(newer['lines'], ['web-1 | GET /about'])

    def test_should_say_how_many_lines_were_let_go_before_a_reader_behind_read_them(self) -> None:
        self.client.get(self.url(self.live))
        with mock.patch('apps.deployments.services.runtime_logs.KEEP_LINES', 2):
            RuntimeLogs.receive(self.machine.pk, {'id': str(self.live.pk), 'lines': ['web-1 | a', 'web-1 | b', 'web-1 | c', 'web-1 | d']})

        behind = self.client.get(self.url(self.live, after=1)).data
        joining = self.client.get(self.url(self.live)).data

        self.assertEqual((behind['lines'], behind['skipped'], behind['cursor']), (['web-1 | c', 'web-1 | d'], 1, 4))
        self.assertEqual((joining['lines'], joining['skipped']), (['web-1 | c', 'web-1 | d'], 0))

    def test_should_push_each_batch_numbered_to_whoever_watches(self) -> None:
        with mock.patch('apps.deployments.services.runtime_logs.RealtimeBus') as bus:
            RuntimeLogs.receive(self.machine.pk, {'id': str(self.live.pk), 'lines': ['web-1 | up', 'web-1 | GET /']})
            RuntimeLogs.receive(self.machine.pk, {'id': str(self.live.pk), 'lines': ['web-1 | GET /about']})

        sent = [(call.args, call.kwargs) for call in bus.runtime_log.publish.call_args_list]
        self.assertEqual(sent, [
            ((str(self.live.pk), 'appended'), {'cursor': 2, 'lines': ['web-1 | up', 'web-1 | GET /']}),
            ((str(self.live.pk), 'appended'), {'cursor': 3, 'lines': ['web-1 | GET /about']}),
        ])

    def test_should_push_what_a_followed_deploy_runs_after_each_report_from_its_server(self) -> None:
        other = _online_machine(self.project, name='Other box')
        with mock.patch('apps.deployments.services.runtime_events.RealtimeBus') as bus:
            RuntimeEvents.reported(self.machine.pk)
            RuntimeLogs.keep_following(self.live.pk)
            RuntimeEvents.reported(other.pk)
            RuntimeEvents.reported(self.machine.pk)

        bus.runtime.publish.assert_called_once()
        self.assertEqual(bus.runtime.publish.call_args.args, (self.live.pk, 'ran'))
        self.assertEqual(bus.runtime.publish.call_args.kwargs['is_server_online'], True)

    def test_should_keep_lines_only_from_the_server_the_deploy_runs_on(self) -> None:
        self.client.get(self.url(self.live))
        other = _online_machine(self.project, name='Other box')

        RuntimeLogs.receive(other.pk, {'id': str(self.live.pk), 'lines': ['forged']})

        self.assertEqual(self.client.get(self.url(self.live)).data['lines'], [])

    def test_should_list_only_this_deploys_containers(self) -> None:
        Machine.objects.filter(pk=self.machine.pk).update(containers=[
            {'name': 'shop-web-1', 'service': 'web', 'image': 'shop-web', 'state': 'running', 'health': 'healthy',
             'started_at': '2026-11-18T10:00:00Z', 'group': self.staging.label, 'group_kind': 'compose',
             'ports': [], 'exposed': ['3000/tcp']},
            {'name': 'other-web-1', 'service': 'web', 'state': 'running', 'group': 'other', 'group_kind': 'compose'},
        ])

        containers = self.client.get(self.url(self.live)).data['containers']

        self.assertEqual([(each['name'], each['state'], each['health']) for each in containers], [('shop-web-1', 'running', 'healthy')])
        self.assertEqual((containers[0]['ports'], containers[0]['exposed']), ([], ['3000/tcp']))

    def test_should_say_when_its_server_is_offline_and_its_containers_are_only_as_last_reported(self) -> None:
        online = self.client.get(self.url(self.live)).data
        Machine.objects.filter(pk=self.machine.pk).update(state=MachineState.OFFLINE)

        offline = self.client.get(self.url(self.live)).data

        self.assertEqual((online['is_server_online'], offline['is_server_online']), (True, False))
        self.assertIn('reported_at', offline)

    def test_should_refuse_a_deploy_that_is_not_the_one_served(self) -> None:
        newer = self._deploy(DeploymentState.SUCCEEDED)

        refused = self.client.get(self.url(self.live))
        served = self.client.get(self.url(newer))

        self.assertEqual((refused.status_code, served.status_code), (400, 200))
