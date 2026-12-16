"""What a preview may use: the size a release asks for, held to the host's
maximums, and the database volumes the host reports."""

from __future__ import annotations

from unittest import mock

from django.test import SimpleTestCase

from services.preview_host.server.config import config
from services.preview_host.server.daemon import Policy, Resources
from services.preview_host.server.environments import Environments
from services.preview_host.server.environments.addons import Addons
from services.preview_host.server.naming import Labels, Names


class ResourcesTests(SimpleTestCase):
    def test_should_use_the_size_a_release_asks_for(self) -> None:
        resources = Resources.parse({'cpus': 1, 'memory_mb': 1024})

        self.assertEqual((resources.cpus, resources.memory_mb), (1.0, 1024))

    def test_should_hold_a_size_to_the_hosts_maximums(self) -> None:
        with mock.patch.multiple(config, max_app_cpus=1.0, max_app_memory_mb=768):
            resources = Resources.parse({'cpus': 4, 'memory_mb': 4096})

        self.assertEqual((resources.cpus, resources.memory_mb), (1.0, 768))

    def test_should_fall_back_to_the_defaults_without_a_size(self) -> None:
        self.assertEqual(Resources.parse(None), Resources.default())
        self.assertEqual(Resources.parse({'cpus': 'lots', 'memory_mb': -1}), Resources.default())

    def test_should_give_the_container_what_was_asked(self) -> None:
        options = Policy().app(Resources(cpus=1.0, memory_mb=1024))

        self.assertEqual((options['nano_cpus'], options['mem_limit']), (1_000_000_000, '1024m'))


class AddonSizeTests(SimpleTestCase):
    def setUp(self) -> None:
        self.client = mock.Mock()
        self.names = Names('r1')

    def existing(self, memory_mb: int):
        container = mock.Mock(status='running', labels={Labels.PORT: '6379'})
        container.attrs = {'HostConfig': {'Memory': memory_mb * 1024 * 1024}}
        return container

    def test_should_recreate_redis_at_a_new_size(self) -> None:
        old = self.existing(64)
        self.client.containers.get.return_value = old

        Addons(self.client).ensure(self.names, 'r1.preview.test', {'redis': {'memory_mb': 128}})

        old.remove.assert_called_with(force=True)
        command = self.client.containers.run.call_args.kwargs['command']
        self.assertIn('112mb', command)

    def test_should_leave_redis_running_at_the_same_size(self) -> None:
        self.client.containers.get.return_value = self.existing(128)

        Addons(self.client).ensure(self.names, 'r1.preview.test', {'redis': {'memory_mb': 128}})

        self.client.containers.run.assert_not_called()

    def test_should_remove_an_addon_no_longer_asked_for(self) -> None:
        redis = self.existing(64)
        self.client.containers.get.side_effect = lambda name: redis if name.endswith('-redis') else mock.DEFAULT

        with mock.patch.object(Addons, '_running', return_value=True):
            Addons(self.client).ensure(self.names, 'r1.preview.test', {'postgres': {}})

        redis.remove.assert_called_once_with(force=True)


class DatabaseSizeTests(SimpleTestCase):
    def test_should_report_each_environments_postgres_volume(self) -> None:
        client = mock.Mock()
        client.df.return_value = {'Volumes': [
            {'Name': Names('r1').volume('postgres'), 'Labels': {Labels.REF: 'r1'}, 'UsageData': {'Size': 2048}},
            {'Name': 'someone-elses', 'Labels': {}, 'UsageData': {'Size': 9}},
        ]}

        self.assertEqual(Environments(client).database_sizes(), {'r1': 2048})


class HoldTests(SimpleTestCase):
    def test_should_sleep_and_mark_a_held_environment(self) -> None:
        client = mock.Mock()
        client.volumes.get.side_effect = Exception('no such volume')
        client.containers.list.return_value = []

        Environments(client).hold('r1', True)

        client.volumes.create.assert_called_once()
        self.assertEqual(client.volumes.create.call_args.kwargs['name'], Names('r1').hold())

    def test_should_remove_the_mark_when_released(self) -> None:
        client = mock.Mock()

        Environments(client).hold('r1', False)

        client.volumes.get.return_value.remove.assert_called_once_with(force=True)

    def test_should_show_a_paused_page_instead_of_waking_a_held_preview(self) -> None:
        from services.preview_host.server.waker import Waker

        client = mock.Mock()
        stopped = mock.Mock(status='exited', labels={Labels.REF: 'r1'})
        client.containers.list.return_value = [stopped]

        status, page = Waker(client).visit('r1.preview.test')

        self.assertEqual(status, 403)
        self.assertIn('paused', page)
        stopped.start.assert_not_called()
