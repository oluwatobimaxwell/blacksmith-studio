"""What the launcher will do to a container, and to which ones."""

from __future__ import annotations

from unittest import mock

from django.test import SimpleTestCase


def _containers(labels: dict):
    from services.launcher.server.containers import Containers

    container = mock.Mock(labels=labels)
    container.exec_run.return_value = mock.Mock(exit_code=0, output=(b'ok', b''))
    client = mock.Mock()
    client.containers.get.return_value = container
    return Containers(client=client), container


class OwnershipTests(SimpleTestCase):
    """Exec, logs and remove reach only a sandbox this service started:
    the launcher token must not be a way into the database's container."""

    def test_should_run_in_its_own_sandbox(self) -> None:
        from services.launcher.server.config import config

        containers, _ = _containers({config.OWNER_LABEL: config.OWNER_VALUE})

        self.assertEqual(containers.run_in('c1', ['true'])['code'], 0)

    def test_should_bound_how_long_a_command_may_run(self) -> None:
        """The daemon's exec has no timeout of its own."""
        from services.launcher.server.config import config

        containers, container = _containers({config.OWNER_LABEL: config.OWNER_VALUE})

        containers.run_in('c1', ['git', 'clone', 'x'])

        argv = container.exec_run.call_args.args[0]
        self.assertEqual(argv[0], 'timeout')
        self.assertIn(str(config.EXEC_TIMEOUT_SECONDS), argv)
        self.assertEqual(argv[-3:], ['git', 'clone', 'x'])

    def test_should_refuse_to_run_in_anything_else(self) -> None:
        from services.launcher.server.containers import LauncherError

        containers, container = _containers({})

        with self.assertRaises(LauncherError):
            containers.run_in('postgres', ['cat', '/etc/shadow'])
        container.exec_run.assert_not_called()

    def test_should_not_remove_or_read_anything_else(self) -> None:
        containers, container = _containers({'com.docker.compose.service': 'postgres'})

        containers.remove('postgres')

        container.remove.assert_not_called()
        self.assertEqual(containers.logs('postgres'), '')


class SandboxShapeTests(SimpleTestCase):
    def test_should_mount_nothing_of_the_hosts(self) -> None:
        from services.launcher.server.containers import Containers

        self.assertNotIn('volumes', Containers._options('bsx-1', '1', 'agent'))

    def test_should_give_a_sandbox_that_keeps_work_its_own_volume(self) -> None:
        from services.launcher.server.containers import Containers

        volumes = Containers._options('bsx-1', '1', 'agent', keeps_work=True)['volumes']

        self.assertEqual(volumes['bsx-1-work'], {'bind': '/workspace', 'mode': 'rw'})

    def test_should_give_a_sandbox_the_shared_toolchains_read_only(self) -> None:
        from services.launcher.server.config import config
        from services.launcher.server.containers import Containers

        options = Containers._options('bsx-1', '1', 'agent', keeps_work=True)

        self.assertEqual(options['volumes'][config.TOOLCHAINS_VOLUME], {'bind': '/opt/toolchains', 'mode': 'ro'})
        self.assertEqual(options['environment']['MISE_SHARED_INSTALL_DIRS'], '/opt/toolchains/installs')

    def test_should_share_only_known_tools_at_plain_versions(self) -> None:
        from services.launcher.server.containers import Containers

        shared = Containers(mock.Mock()).toolchains.shared([
            'java@21.0.13.1+2.0.LTS', 'node@22.11.0', 'asdf:evil@1', 'ruby@3.3.0', 'java@21; rm -rf /', 'go@',
        ])

        self.assertEqual(shared, ['java@21.0.13.1+2.0.LTS', 'node@22.11.0'])

    def test_should_install_nothing_it_does_not_share(self) -> None:
        from services.launcher.server.containers import Containers

        client = mock.Mock()

        self.assertEqual(Containers(client).toolchains.install(['ruby@3.3.0']), [])
        client.containers.run.assert_not_called()

    def test_should_not_remove_a_volume_that_is_not_a_sandboxs(self) -> None:
        from services.launcher.server.containers import Containers

        client = mock.Mock()
        client.volumes.get.return_value.attrs = {'Labels': {}}
        Containers(client).volumes.remove('1')

        client.volumes.get.return_value.remove.assert_not_called()

    def test_should_remove_a_sandboxs_volume(self) -> None:
        from services.launcher.server.containers import Containers

        client = mock.Mock()
        client.volumes.get.return_value.attrs = {'Labels': {'blacksmith.sandbox': 'agent-run'}}
        Containers(client).volumes.remove('1')

        client.volumes.get.assert_called_once_with('bsx-1-work')
        client.volumes.get.return_value.remove.assert_called_once_with(force=True)

    def test_should_bound_its_processes_and_give_it_no_swap(self) -> None:
        from services.launcher.server.config import config
        from services.launcher.server.containers import Containers

        options = Containers._options('bsx-1', '1', 'agent')

        self.assertEqual(options['pids_limit'], config.PIDS_LIMIT)
        self.assertEqual(options['memswap_limit'], options['mem_limit'])

    def test_should_give_an_apps_backend_a_small_share_and_bring_it_back_after_a_crash(self) -> None:
        from services.launcher.server.config import config
        from services.launcher.server.containers import Containers

        options = Containers._options('bsx-app-1', 'app-1', 'app-server')

        self.assertEqual(options['mem_limit'], f'{config.APP_SERVER_MEMORY_MB}m')
        self.assertEqual(options['pids_limit'], config.APP_SERVER_PIDS_LIMIT)
        self.assertEqual(options['restart_policy'], {'Name': 'on-failure', 'MaximumRetryCount': 5})
        self.assertNotIn('volumes', options)
        self.assertNotIn('restart_policy', Containers._options('bsx-1', '1', 'agent'))

    def test_should_start_no_apps_backend_without_a_network_of_its_own(self) -> None:
        from services.launcher.server.config import config
        from services.launcher.server.errors import LauncherError

        containers, _ = _containers({})
        with mock.patch.object(config, 'APP_SERVER_NETWORK', ''), mock.patch.object(config, 'NETWORK', 'sandbox'):
            with self.assertRaisesRegex(LauncherError, 'APP_SERVER_NETWORK'):
                containers.create(ref='app-1', role='app-server')

        containers.client.containers.run.assert_not_called()

    def test_should_mark_an_apps_backend_apart_from_sandboxes(self) -> None:
        """So what sweeps and counts sandboxes, which asks for the sandboxes' owner value, never takes it."""
        from services.launcher.server.config import config
        from services.launcher.server.containers import Containers

        app = Containers._options('bsx-app-1', 'app-1', 'app-server')['labels']
        sandbox = Containers._options('bsx-1', '1', 'agent')['labels']

        self.assertEqual(
            (app[config.OWNER_LABEL], sandbox[config.OWNER_LABEL]), (config.APP_OWNER_VALUE, config.OWNER_VALUE)
        )
        self.assertTrue(config.owns(app) and config.owns(sandbox))
        self.assertFalse(config.owns({config.OWNER_LABEL: 'someone-else'}))

    def test_should_find_only_its_own_whatever_their_owner_value(self) -> None:
        from services.launcher.server.config import config
        from services.launcher.server.containers import Containers

        client = mock.Mock()
        client.containers.list.return_value = [
            mock.Mock(id='ours', labels={config.OWNER_LABEL: config.APP_OWNER_VALUE}, attrs={}),
            mock.Mock(id='theirs', labels={config.OWNER_LABEL: 'someone-else'}, attrs={}),
        ]
        with mock.patch('services.launcher.server.containers.ImageFreshness'):
            found = Containers(client=client).find(config.ID_LABEL, 'app-1')

        self.assertEqual([one['id'] for one in found], ['ours'])
        client.containers.list.assert_called_once_with(
            all=True, filters={'label': [config.OWNER_LABEL, f'{config.ID_LABEL}=app-1']}
        )

    def test_should_tell_an_apps_backend_only_where_studio_and_its_proxy_are(self) -> None:
        from services.launcher.server.config import Config

        with mock.patch.object(Config, 'APP_EGRESS_PROXY', 'http://app-egress:8888'):
            env = Config().env_for('app-server')

        self.assertEqual(
            (env['STUDIO_URL'], env['PORT'], env['APP_EGRESS_PROXY']),
            (Config.APP_SERVER_STUDIO_URL, '8766', 'http://app-egress:8888'),
        )
        self.assertNotIn('SANDBOXED', env)

    def test_should_bound_its_disk_only_where_the_node_can(self) -> None:
        """Docker refuses to start anything with a size on storage that
        cannot enforce one."""
        from services.launcher.server.config import Config
        from services.launcher.server.containers import Containers

        self.assertNotIn('storage_opt', Containers._options('bsx-1', '1', 'agent'))
        with mock.patch.object(Config, 'DISK_SIZE', '20G'):
            self.assertEqual(Containers._options('bsx-1', '1', 'agent')['storage_opt'], {'size': '20G'})

    def test_should_send_its_traffic_through_the_egress_proxy(self) -> None:
        from services.launcher.server.config import Config

        with mock.patch.object(Config, 'EGRESS_PROXY', 'http://egress:8888'), \
                mock.patch.object(Config, 'NO_PROXY', 'backend'):
            env = Config().env_for()

        self.assertEqual(env['HTTPS_PROXY'], 'http://egress:8888')
        self.assertEqual(env['https_proxy'], 'http://egress:8888')
        self.assertEqual(env['NO_PROXY'], 'backend')

    def test_should_set_no_proxy_without_an_egress(self) -> None:
        from services.launcher.server.config import Config

        with mock.patch.object(Config, 'EGRESS_PROXY', ''):
            self.assertNotIn('HTTPS_PROXY', Config().env_for())


class StatsTests(SimpleTestCase):
    def test_should_answer_the_reading_and_the_cpu_allowance(self) -> None:
        from services.launcher.server.config import config

        containers, container = _containers({config.OWNER_LABEL: config.OWNER_VALUE})
        container.stats.return_value = {'pids_stats': {'current': 3}}
        container.attrs = {'HostConfig': {'NanoCpus': 2_000_000_000}}

        self.assertEqual(containers.stats('c1'), {'stats': {'pids_stats': {'current': 3}}, 'cpus': 2.0})

    def test_should_not_read_anything_else(self) -> None:
        from services.launcher.server.containers import LauncherError

        containers, container = _containers({})

        with self.assertRaises(LauncherError):
            containers.stats('postgres')
        container.stats.assert_not_called()



class CredentialTests(SimpleTestCase):
    def test_should_give_a_sandbox_no_model_credential(self) -> None:
        from services.launcher.server.config import Config

        with mock.patch.dict('os.environ', {'CLAUDE_CODE_AUTH_TOKEN': 'sk-test'}):
            env = Config().env_for()

        self.assertNotIn('sk-test', env.values())
        self.assertNotIn('CLAUDE_CODE_AUTH_TOKEN', env)


class SandboxMarkTests(SimpleTestCase):
    def test_should_mark_every_sandbox_as_one(self) -> None:
        """What gives its agent the code graph, and a writing run the whole shell."""
        from services.launcher.server.config import config

        self.assertEqual(config.env_for().get('SANDBOXED'), '1')


class SidecarTokenTests(SimpleTestCase):
    """Every sandbox shares a network; the token is what stops one driving another."""

    def test_should_hand_the_container_its_token(self) -> None:
        from services.launcher.server.containers import Containers

        env = Containers._options('bsx-1', '1', 'agent', 'k' * 64)['environment']

        self.assertEqual(env['SIDECAR_TOKEN'], 'k' * 64)
        self.assertEqual(env['SANDBOXED'], '1')

    def test_should_accept_only_a_long_plain_token(self) -> None:
        from services.launcher.server.handler import LauncherHandler

        self.assertTrue(LauncherHandler._is_token('a' * 64))
        for bad in ('', 'short', 'a' * 20 + ' ' + 'a' * 20, 'a' * 200, 'a$' * 20):
            self.assertFalse(LauncherHandler._is_token(bad), bad)



class LogsTailTests(SimpleTestCase):
    def test_should_read_a_count(self) -> None:
        from services.launcher.server.handler import LauncherHandler

        self.assertEqual(LauncherHandler._tail('20'), 20)

    def test_should_refuse_anything_else(self) -> None:
        from services.launcher.server.handler import LauncherHandler

        for raw in ('abc', '', '-1', '1.5'):
            self.assertIsNone(LauncherHandler._tail(raw), raw)


class VolumeRestoreTests(SimpleTestCase):
    def test_should_refuse_to_restore_over_a_volume_in_use(self) -> None:
        from services.launcher.server.containers import Containers
        from services.launcher.server.errors import LauncherError

        client = mock.Mock()
        volume = client.volumes.get.return_value
        volume.attrs = {'Labels': {'blacksmith.sandbox': 'agent-run'}}
        volume.remove.side_effect = RuntimeError('volume is in use')

        with self.assertRaises(LauncherError):
            Containers(client).volumes.restore('1', url='https://b/1', key=b'k' * 32)

        client.volumes.create.assert_not_called()
        client.containers.create.assert_not_called()
