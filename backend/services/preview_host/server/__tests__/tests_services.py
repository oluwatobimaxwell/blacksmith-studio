"""What the host reports about an environment's services."""

from __future__ import annotations

from unittest import mock

from django.test import SimpleTestCase

from services.preview_host.server.environments import Environments, ServiceReport
from services.preview_host.server.naming import Labels


def container(name: str, service: str, *, role: str = Labels.APP, created: str = '2026-10-02T10:00:00Z', env=()):
    one = mock.Mock(status='running')
    one.name = name
    one.labels = {
        Labels.SERVICE: service, Labels.ROLE: role, Labels.PORT: '8000',
        Labels.PATHS: '/api,/admin', Labels.RELEASE: 'r1',
    }
    one.attrs = {
        'Created': created,
        'State': {'Health': {'Status': 'healthy'}, 'StartedAt': '2026-10-02T10:00:01Z'},
        'HostConfig': {'NanoCpus': 500_000_000, 'Memory': 512 * 1024 * 1024},
        'Config': {'Image': 'bsx-preview/r:x-api', 'Env': list(env)},
        'RestartCount': 0,
    }
    return one


class ServiceReportTests(SimpleTestCase):
    def test_should_name_only_the_variables_set_for_the_service(self) -> None:
        client = mock.Mock()
        client.images.get.return_value.attrs = {'Config': {'Env': ['PATH=/usr/bin', 'LANG=C']}}
        api = container('pv-r-api-x', 'api', env=['PATH=/usr/bin', 'LANG=C', 'DATABASE_URL=postgres://secret', 'DJANGO_ENV=production'])

        report = ServiceReport(client).describe(api)

        self.assertEqual(report['env'], ['DATABASE_URL', 'DJANGO_ENV'])
        self.assertNotIn('secret', str(report))

    def test_should_read_limits_address_and_routes(self) -> None:
        client = mock.Mock()
        client.images.get.side_effect = Exception('gone')

        report = ServiceReport(client).describe(container('pv-r-api-x', 'api'))

        self.assertEqual((report['cpus'], report['memory_mb']), (0.5, 512))
        self.assertEqual(report['address'], 'pv-r-api-x:8000')
        self.assertEqual(report['paths'], ['/api', '/admin'])
        self.assertEqual(report['health'], 'healthy')


class ServicesTests(SimpleTestCase):
    def test_should_list_each_service_once_apps_first(self) -> None:
        old = container('pv-r-api-old', 'api', created='2026-10-01T10:00:00Z')
        new = container('pv-r-api-new', 'api', created='2026-10-02T10:00:00Z')
        postgres = container('pv-r-postgres', 'postgres', role=Labels.ADDON)
        client = mock.Mock()
        client.containers.list.return_value = [postgres, old, new]
        client.images.get.side_effect = Exception('gone')

        services = Environments(client).services('r')

        self.assertEqual([(one['name'], one['address'].split(':')[0]) for one in services], [
            ('api', 'pv-r-api-new'), ('postgres', 'pv-r-postgres'),
        ])
