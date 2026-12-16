"""The agent's deploys: the code unpacked, the variables written, the log masked, and Compose run."""

from __future__ import annotations

import asyncio
import json
import io
import tarfile
import tempfile
from pathlib import Path
from unittest import mock

from django.test import SimpleTestCase

from services.machine_agent.agent.compose_deploy import ComposeDeploy
from services.machine_agent.agent.compose_override import ComposeOverride
from services.machine_agent.agent.deploy_layout import DeployLayout
from services.machine_agent.agent.deploy_log import DeployLog
from services.machine_agent.agent.deploy_rules import DeployRules
from services.machine_agent.agent.deploys import Deploys
from services.machine_agent.agent.edge_router import PLUGIN_LABEL, EdgeRouter
from services.machine_agent.agent.env_file import EnvFile
from services.machine_agent.agent.environment_override import EnvironmentOverride
from services.machine_agent.agent.outbox import Outbox
from services.machine_agent.agent.router_plugin import RouterPlugin
from services.machine_agent.agent.runtime_logs import RuntimeLogs
from services.machine_agent.agent.source_archive import SourceArchive


def _tarball(files: dict[str, str], extra: list[tarfile.TarInfo] = ()) -> io.BytesIO:
    buffer = io.BytesIO()
    with tarfile.open(fileobj=buffer, mode='w:gz') as tar:
        for name, text in files.items():
            data = text.encode()
            info = tarfile.TarInfo(f'acme-shop-abc123/{name}')
            info.size = len(data)
            tar.addfile(info, io.BytesIO(data))
        for info in extra:
            tar.addfile(info)
    buffer.seek(0)
    return buffer


def _drain(outbox: Outbox) -> list[dict]:
    taken = []
    while outbox._items:
        taken.append(outbox._items.popleft())
    return taken


def _not_a_stack():
    """Swarm knows no stack of the project: it deploys and follows with Compose."""
    return mock.patch('services.machine_agent.agent.stack_commands.StackCommands.running', new=mock.AsyncMock(return_value=[]))


class SourceArchiveTests(SimpleTestCase):
    def test_should_unpack_below_githubs_top_folder(self) -> None:
        with tempfile.TemporaryDirectory() as folder:
            SourceArchive.extract(_tarball({'compose.yml': 'services: {}', 'app/main.py': 'print()'}), Path(folder))

            self.assertEqual((Path(folder) / 'compose.yml').read_text(), 'services: {}')
            self.assertTrue((Path(folder) / 'app' / 'main.py').is_file())

    def test_should_refuse_a_link_leading_out_of_the_folder(self) -> None:
        link = tarfile.TarInfo('acme-shop-abc123/escape')
        link.type, link.linkname = tarfile.SYMTYPE, '/etc/passwd'

        with tempfile.TemporaryDirectory() as folder, self.assertRaises(tarfile.TarError):
            SourceArchive.extract(_tarball({}, [link]), Path(folder))


class EnvFileTests(SimpleTestCase):
    def test_should_put_ours_after_the_repositorys_own_readable_by_root_alone(self) -> None:
        with tempfile.TemporaryDirectory() as folder:
            (Path(folder) / '.env').write_text('PORT=3000')
            env = EnvFile(Path(folder))
            env.write({'API_KEY': 'a$b', 'NOTE': "it's"})

            self.assertEqual(env.path.read_text(), 'PORT=3000\nAPI_KEY=\'a$b\'\nNOTE="it\'s"\n')
            self.assertEqual(env.path.stat().st_mode & 0o777, 0o600)
            env.remove()
            self.assertFalse(env.path.exists())


class DeployLogTests(SimpleTestCase):
    def test_should_mask_secret_values_and_send_in_batches(self) -> None:
        outbox = Outbox()
        log = DeployLog(outbox, 'd1', ['sk-123456', 'ab'])
        log.write('key is sk-123456, flag ab')
        log.flush()

        self.assertEqual(_drain(outbox), [{'type': 'deploy_log', 'id': 'd1', 'lines': ['key is ••••••, flag ab']}])


class ComposeDeployTestCase(SimpleTestCase):
    def _run(self, folder: Path, files: dict[str, str], exit_code: int = 0, **message) -> tuple[list[dict], list]:
        outbox = Outbox()
        self.router = mock.Mock()
        process = mock.Mock(returncode=exit_code, stdout=_lines([b'Container shop-web-1  Started\n']))
        process.wait = mock.AsyncMock(return_value=exit_code)
        listing = mock.Mock(returncode=0, communicate=mock.AsyncMock(return_value=(b'web\nworker\n', b'')))
        config = {'services': {'web': {'image': 'nginx'}, 'worker': {'build': {'context': '.'}}, 'api': {'build': {'context': '.'}}}}
        described = mock.Mock(returncode=0, communicate=mock.AsyncMock(return_value=(json.dumps(config).encode(), b'warning: X is not set')))
        commands = []

        async def spawn(*command, **kwargs):
            if 'config' in command:
                return described if '--format' in command else listing
            commands.append((command, kwargs['cwd'], (kwargs['cwd'] / '.env').read_text()))
            return process

        given = {'id': 'd1', 'name': 'shop', 'source_url': 'https://x', 'compose_file': 'compose.yml',
                 'variables': {'API_KEY': 'sk-123456'}, 'masked': ['sk-123456'], **message}
        with mock.patch('urllib.request.urlopen', return_value=_tarball(files)), \
                mock.patch('asyncio.create_subprocess_exec', side_effect=spawn), _not_a_stack():
            asyncio.run(ComposeDeploy(folder, given, outbox, self.router).run())
        return _drain(outbox), commands


class ComposeDeployTests(ComposeDeployTestCase):
    def test_should_deploy_each_commit_from_a_folder_of_its_own_keeping_the_one_before(self) -> None:
        with tempfile.TemporaryDirectory() as folder:
            layout = DeployLayout(Path(folder), 'shop')
            (layout.folder / 'source').mkdir(parents=True)
            for commit in ('a' * 40, 'b' * 40, 'c' * 40):
                self._run(Path(folder), {'compose.yml': 'services: {}'}, commit=commit)

            self.assertEqual(sorted(each.name for each in layout.releases.iterdir()), ['b' * 12, 'c' * 12])
            self.assertEqual(layout.source, layout.release('c' * 12))
            self.assertFalse((layout.folder / 'source').exists())

    def test_should_use_a_commit_already_on_the_server_as_it_is(self) -> None:
        with tempfile.TemporaryDirectory() as folder:
            layout = DeployLayout(Path(folder), 'shop')
            self._run(Path(folder), {'compose.yml': 'services: {}'}, commit='a' * 40)
            (layout.release('a' * 12) / 'kept').write_text('still here')

            sent, _ = self._run(Path(folder), {'compose.yml': 'services: {}'}, commit='a' * 40)

            self.assertTrue((layout.release('a' * 12) / 'kept').is_file())
            self.assertIn('aaaaaaa is on the server already.', [line for each in sent if each['type'] == 'deploy_log' for line in each['lines']])

    def test_should_keep_running_the_last_release_when_a_deploy_fails(self) -> None:
        with tempfile.TemporaryDirectory() as folder:
            layout = DeployLayout(Path(folder), 'shop')
            self._run(Path(folder), {'compose.yml': 'services: {}'}, commit='a' * 40)

            self._run(Path(folder), {'compose.yml': 'services: {}'}, exit_code=1, commit='b' * 40)

            self.assertEqual(layout.source, layout.release('a' * 12))

    def test_should_run_compose_up_with_the_variables_then_take_them_away(self) -> None:
        with tempfile.TemporaryDirectory() as folder:
            sent, commands = self._run(Path(folder), {'compose.yml': 'services: {}'})

            self.assertEqual([each[0][-2:] for each in commands[:2]], [('build', 'worker'), ('build', 'api')])
            command, cwd, env = commands[2]
            self.assertEqual(command[-3:], ('up', '-d', '--remove-orphans'))
            self.assertEqual((cwd, env), (Path(folder) / 'shop' / 'releases' / 'd1', "API_KEY='sk-123456'\n"))
            self.assertFalse((cwd / '.env').exists())
            self.assertEqual(sent[-1], {'type': 'deploy_done', 'id': 'd1', 'ok': True, 'error': ''})
            stages = [(each['stage'], each['service']) for each in sent if each['type'] == 'deploy_stage']
            self.assertEqual(stages, [('download', ''), ('build', 'worker'), ('build', 'api'), ('start', '')])

    def test_should_build_from_scratch_when_asked_to_rebuild(self) -> None:
        with tempfile.TemporaryDirectory() as folder:
            _, commands = self._run(Path(folder), {'compose.yml': 'services: {}'}, rebuild=True)

            self.assertEqual([each[0][-4:] for each in commands[:2]], [
                ('build', '--no-cache', '--pull', 'worker'), ('build', '--no-cache', '--pull', 'api'),
            ])

    def test_should_hand_every_service_the_variables_then_take_the_file_away(self) -> None:
        with tempfile.TemporaryDirectory() as folder:
            _, commands = self._run(Path(folder), {'compose.yml': 'services: {}'})

            up = commands[-1][0]
            override = Path(folder) / 'shop' / 'blacksmith.environment.yml'
            self.assertIn(str(override), up)
            self.assertFalse(override.exists())

    def test_should_say_why_when_the_compose_file_is_missing_or_compose_fails(self) -> None:
        with tempfile.TemporaryDirectory() as folder:
            missing, _ = self._run(Path(folder), {'docker-compose.yml': ''})
            failed, _ = self._run(Path(folder), {'compose.yml': ''}, exit_code=1, id='d2')

        self.assertEqual(missing[-1]['error'], 'There is no compose.yml in this commit.')
        self.assertIn('exit code 1', failed[-1]['error'])

    def test_should_route_each_web_service_through_the_router(self) -> None:
        web = [
            {'service': 'web', 'port': 3000, 'host': 'shop.box-1a2b.example.dev'},
            {'service': 'worker', 'port': 8000, 'host': 'shop-worker.box-1a2b.example.dev'},
        ]
        with tempfile.TemporaryDirectory() as folder:
            sent, commands = self._run(Path(folder), {'compose.yml': 'services: {}'}, web=web)

            override = Path(folder) / 'shop' / 'blacksmith.override.yml'
            command = commands[-1][0]
            self.assertEqual(command[command.index('-f') + 3], str(override))
            self.assertIn('Host(`shop-worker.box-1a2b.example.dev`)', override.read_text())
        self.router.ensure.assert_called_once()
        self.assertIn('Deployed at https://shop.box-1a2b.example.dev, https://shop-worker.box-1a2b.example.dev', sent[-2]['lines'])

    def test_should_say_so_when_the_web_service_is_not_in_the_compose_file(self) -> None:
        with tempfile.TemporaryDirectory() as folder:
            sent, commands = self._run(Path(folder), {'compose.yml': ''}, web=[{'service': 'api', 'port': 80, 'host': 'a.b.c'}])

        self.assertEqual((commands, sent[-1]['error']), ([], 'There is no service called api in compose.yml.'))
        self.router.ensure.assert_not_called()


class ComposeOverrideTests(SimpleTestCase):
    def test_should_join_each_web_service_to_the_router_with_its_address_and_port(self) -> None:
        import json

        with tempfile.TemporaryDirectory() as folder:
            override = ComposeOverride(Path(folder) / 'override.yml')
            override.write('shop', [
                {'service': 'web', 'port': 3000, 'host': 'shop.box.example.dev'},
                {'service': 'api', 'port': 8000, 'host': 'shop-api.box.example.dev'},
            ])
            written = json.loads(override.path.read_text())

        web = written['services']['web']
        self.assertEqual(web['networks'], ['default', 'blacksmith-edge'])
        self.assertEqual(web['labels']['traefik.http.services.shop-web.loadbalancer.server.port'], '3000')
        self.assertEqual(written['services']['api']['labels']['traefik.http.routers.shop-api.rule'], 'Host(`shop-api.box.example.dev`)')
        self.assertEqual(written['networks'], {'blacksmith-edge': {'external': True}})

    def test_should_send_a_route_under_review_through_the_plugin(self) -> None:
        import json

        review = {'script': 'https://team.example.com/snip.js', 'origins': ['https://team.example.com', 'http://localhost:5176']}
        with tempfile.TemporaryDirectory() as folder:
            override = ComposeOverride(Path(folder) / 'override.yml')
            override.write('shop', [
                {'service': 'web', 'port': 3000, 'host': 'shop.box.example.dev', 'review': review},
                {'service': 'api', 'port': 8000, 'host': 'shop-api.box.example.dev'},
            ])
            written = json.loads(override.path.read_text())

        web = written['services']['web']['labels']
        self.assertEqual(web['traefik.http.routers.shop-web.middlewares'], 'shop-web-review')
        self.assertEqual(web['traefik.http.middlewares.shop-web-review.plugin.review.script'], 'https://team.example.com/snip.js')
        self.assertEqual(web['traefik.http.middlewares.shop-web-review.plugin.review.origins'], 'https://team.example.com,http://localhost:5176')
        self.assertNotIn('traefik.http.routers.shop-api.middlewares', written['services']['api']['labels'])


class EdgeRouterTests(SimpleTestCase):
    def test_should_start_the_router_once_and_start_it_again_when_stopped(self) -> None:
        from docker.errors import NotFound

        docker = mock.Mock()
        docker.networks.list.return_value = []
        docker.containers.get.side_effect = NotFound('no')
        EdgeRouter(docker, 8080, 8443).ensure()

        docker.networks.create.assert_called_once_with('blacksmith-edge', driver='bridge')
        self.assertEqual(docker.containers.create.call_args.kwargs['ports'], {'80/tcp': 8080, '443/tcp': 8443})
        docker.containers.create.return_value.start.assert_called_once()

        stopped = mock.Mock(status='exited', labels={PLUGIN_LABEL: RouterPlugin().version()})
        docker.containers.get.side_effect, docker.containers.get.return_value = None, stopped
        EdgeRouter(docker).ensure()
        stopped.start.assert_called_once()

    def test_should_start_the_router_with_our_plugin_unpacked_in_it(self) -> None:
        from docker.errors import NotFound

        docker = mock.Mock()
        docker.networks.list.return_value = []
        docker.containers.get.side_effect = NotFound('no')
        EdgeRouter(docker).ensure()

        created = docker.containers.create.return_value
        command = docker.containers.create.call_args.kwargs['command']
        self.assertIn('--experimental.localPlugins.review.moduleName=github.com/blacksmith/review', command)
        path, archive = created.put_archive.call_args.args
        with tarfile.open(fileobj=io.BytesIO(archive)) as tar:
            names = tar.getnames()
        self.assertEqual(path, '/')
        self.assertIn('plugins-local/src/github.com/blacksmith/review/review.go', names)
        self.assertFalse([name for name in names if name.endswith('_test.go')])

    def test_should_take_away_a_router_whose_plugin_could_not_be_put_in_it(self) -> None:
        from docker.errors import NotFound

        docker = mock.Mock()
        docker.networks.list.return_value = []
        docker.containers.get.side_effect = NotFound('no')
        created = docker.containers.create.return_value
        created.put_archive.return_value = False

        with self.assertRaises(RuntimeError):
            EdgeRouter(docker).ensure()

        created.start.assert_not_called()
        created.remove.assert_called_once_with(force=True)

    def test_should_pull_the_router_before_taking_the_old_one_away(self) -> None:
        docker = mock.Mock()
        docker.networks.list.return_value = [mock.Mock()]
        old = mock.Mock(status='running', labels={PLUGIN_LABEL: 'older'})
        docker.containers.get.return_value = old
        order = mock.Mock()
        order.attach_mock(docker.images.pull, 'pull')
        order.attach_mock(old.remove, 'remove')

        EdgeRouter(docker).ensure()

        self.assertEqual([call[0] for call in order.mock_calls], ['pull', 'remove'])
        docker.images.pull.assert_called_once()

    def test_should_start_a_router_with_another_plugin_again_keeping_its_stacks(self) -> None:
        docker = mock.Mock()
        docker.networks.list.return_value = [mock.Mock()]
        old = mock.Mock(status='running', labels={PLUGIN_LABEL: 'older', 'blacksmith.router.stacks': 'true'})
        docker.containers.get.return_value = old
        EdgeRouter(docker).ensure()

        old.remove.assert_called_once_with(force=True)
        labels = docker.containers.create.call_args.kwargs['labels']
        self.assertEqual(labels[PLUGIN_LABEL], RouterPlugin().version())
        self.assertEqual(labels['blacksmith.router.stacks'], 'true')


class DeployRulesTests(SimpleTestCase):
    def test_should_take_a_web_service_only_with_a_port_and_a_valid_address(self) -> None:
        good = {'service': 'web', 'port': 80, 'host': 'shop.box-1a2b.example.dev'}

        self.assertEqual(DeployRules.web_problem(good), '')
        review = {'script': 'https://team.example.com/snip.js', 'origins': ['https://team.example.com']}
        self.assertEqual(DeployRules.web_problem({**good, 'review': review}), '')
        for bad in (
            {**good, 'service': ''}, {**good, 'port': 0}, {**good, 'host': 'shop.-box.dev'}, {**good, 'host': 'a b'},
            {**good, 'review': {**review, 'origins': []}}, {**good, 'review': {**review, 'script': 'javascript:alert(1)'}},
            {**good, 'review': {**review, 'origins': ['https://a.dev,https://b.dev']}},
        ):
            with self.subTest(bad=bad):
                self.assertTrue(DeployRules.web_problem(bad))

    def test_should_take_a_list_of_web_services_each_named_once(self) -> None:
        web, api = {'service': 'web', 'port': 3000}, {'service': 'api', 'port': 8000}

        self.assertEqual(DeployRules.services_problem([web, api]), '')
        self.assertEqual(DeployRules.services_problem([]), 'Add the service that receives web traffic.')
        self.assertEqual(DeployRules.services_problem([web, {**api, 'service': 'web'}]), 'Name each service that receives web traffic once.')


class StoppingDeployTests(SimpleTestCase):
    def test_should_kill_compose_when_stopped_and_say_so(self) -> None:
        async def stopped_mid_build(folder: Path) -> tuple[list[dict], mock.Mock]:
            outbox = Outbox()
            hanging = mock.Mock(returncode=None, stdout=_hanging(), kill=mock.Mock(), wait=mock.AsyncMock(return_value=-9))
            listing = mock.Mock(returncode=0, communicate=mock.AsyncMock(return_value=(b'web\n', b'')))
            config = {'services': {'web': {'build': {'context': '.'}}}}
            described = mock.Mock(returncode=0, communicate=mock.AsyncMock(return_value=(json.dumps(config).encode(), b'')))

            async def spawn(*command, **kwargs):
                if 'config' in command:
                    return described if '--format' in command else listing
                return hanging

            message = {'id': 'd1', 'name': 'shop', 'source_url': 'https://x', 'compose_file': 'compose.yml'}
            with mock.patch('urllib.request.urlopen', return_value=_tarball({'compose.yml': 'services: {}'})), \
                    mock.patch('asyncio.create_subprocess_exec', side_effect=spawn), _not_a_stack():
                task = asyncio.create_task(ComposeDeploy(folder, message, outbox, mock.Mock()).run())
                while not hanging.stdout.started:
                    await asyncio.sleep(0.01)
                task.cancel()
                await task
            return _drain(outbox), hanging

        with tempfile.TemporaryDirectory() as folder:
            sent, process = asyncio.run(stopped_mid_build(Path(folder)))

            process.kill.assert_called_once()
            self.assertEqual(sent[-1], {'type': 'deploy_done', 'id': 'd1', 'ok': False, 'error': 'Stopped.'})
            self.assertFalse((Path(folder) / 'shop' / 'releases' / 'd1' / '.env').exists())

    def test_should_drop_a_deploy_waiting_its_turn_and_never_run_it_later(self) -> None:
        async def queued() -> list[str]:
            ran: list[str] = []
            release = asyncio.Event()

            async def run(deploy) -> None:
                ran.append(deploy._message['id'])
                await release.wait()

            deploys = Deploys(Path('/nowhere'), Outbox(), mock.Mock(), mock.Mock(), mock.Mock())
            with mock.patch.object(ComposeDeploy, 'run', autospec=True, side_effect=run):
                deploys.handle({'type': 'deploy', 'id': 'd1', 'name': 'shop', 'compose_file': 'compose.yml'})
                deploys.handle({'type': 'deploy', 'id': 'd2', 'name': 'shop', 'compose_file': 'compose.yml'})
                await asyncio.sleep(0.01)
                deploys.handle({'type': 'deploy_stop', 'id': 'd2'})
                deploys.handle({'type': 'deploy', 'id': 'd2', 'name': 'shop', 'compose_file': 'compose.yml'})
                release.set()
                await asyncio.sleep(0.01)
            return ran

        self.assertEqual(asyncio.run(queued()), ['d1'])


class DeploysTests(SimpleTestCase):
    def test_should_refuse_a_name_that_is_not_a_compose_project(self) -> None:
        outbox = Outbox()
        Deploys(Path('/nowhere'), outbox, mock.Mock(), mock.Mock(), mock.Mock()).handle({'type': 'deploy', 'id': 'd1', 'name': '../etc', 'compose_file': 'compose.yml'})

        self.assertEqual(_drain(outbox)[0]['ok'], False)

    def test_should_fail_a_deploy_it_cannot_read_without_stopping(self) -> None:
        outbox = Outbox()
        Deploys(Path('/nowhere'), outbox, mock.Mock(), mock.Mock(), mock.Mock()).handle(
            {'type': 'deploy', 'id': 'd1', 'name': 'shop', 'compose_file': 'compose.yml', 'web': [None]},
        )

        sent = _drain(outbox)[0]
        self.assertEqual((sent['ok'], sent['id']), (False, 'd1'))

    def test_should_run_a_deploy_sent_again_only_once(self) -> None:
        async def twice() -> None:
            deploys = Deploys(Path('/nowhere'), Outbox(), mock.Mock(), mock.Mock(), mock.Mock())
            message = {'type': 'deploy', 'id': 'd1', 'name': 'shop', 'compose_file': 'compose.yml'}
            with mock.patch.object(Deploys, '_run', new=mock.AsyncMock()) as run:
                deploys.handle(message)
                deploys.handle(message)
                await asyncio.sleep(0)
            self.assertEqual(run.await_count, 1)

        asyncio.run(twice())


def _hanging():
    """Output from a Docker Compose that never finishes."""
    class Stream:
        started = False

        def __aiter__(self):
            return self

        async def __anext__(self):
            Stream.started = True
            await asyncio.Event().wait()

    return Stream()


def _lines(lines: list[bytes]):
    class Stream:
        def __aiter__(self):
            return self._each()

        async def _each(self):
            for line in lines:
                yield line

    return Stream()


class RuntimeLogsTests(SimpleTestCase):
    def test_should_follow_a_project_once_and_keep_it_going_when_asked_again(self) -> None:
        async def asked_twice() -> tuple[list, list[dict]]:
            outbox = Outbox()
            process = mock.Mock(returncode=None, stdout=_lines([b'web-1  | key sk-123456\n', b'web-1  | GET /\n']))
            process.kill = mock.Mock(side_effect=lambda: setattr(process, 'returncode', -9))
            process.wait = mock.AsyncMock(return_value=0)
            spawn = mock.AsyncMock(return_value=process)
            with mock.patch('asyncio.create_subprocess_exec', spawn), mock.patch('services.machine_agent.agent.log_follow.FLUSH_SECONDS', 0.01), \
                    _not_a_stack():
                logs = RuntimeLogs(outbox)
                ask = {'type': 'logs_follow', 'id': 'd1', 'name': 'shop-staging', 'tail': 300, 'seconds': 0.05, 'masked': ['sk-123456']}
                logs.handle(ask)
                logs.handle(ask)
                await asyncio.sleep(0.2)
            return spawn.await_args_list, _drain(outbox)

        spawned, sent = asyncio.run(asked_twice())

        self.assertEqual(len(spawned), 1)
        self.assertEqual(
            spawned[0].args,
            ('docker', 'compose', '-p', 'shop-staging', 'logs', '--follow', '--timestamps', '--no-color', '--tail', '300'),
        )
        self.assertEqual(sent, [{'type': 'runtime_log', 'id': 'd1', 'lines': ['web-1  | key ••••••', 'web-1  | GET /']}])

    def test_should_ignore_a_name_that_is_not_a_compose_project(self) -> None:
        async def asked() -> None:
            with mock.patch('asyncio.create_subprocess_exec') as spawn:
                RuntimeLogs(Outbox()).handle({'type': 'logs_follow', 'id': 'd1', 'name': '../etc', 'seconds': 10})
                await asyncio.sleep(0)
                spawn.assert_not_called()

        asyncio.run(asked())


class EnvironmentOverrideTests(SimpleTestCase):
    def test_should_give_each_service_every_variable_with_a_dollar_kept_as_it_is(self) -> None:
        with tempfile.TemporaryDirectory() as folder:
            override = EnvironmentOverride(Path(folder) / 'environment.yml')
            override.write(['web', 'api'], {'ALLOWED_HOSTS': 'shop.example.dev', 'PASSWORD': 'pa$$word'})

            written = json.loads(override.path.read_text())
            self.assertEqual(written['services']['api']['environment'], {'ALLOWED_HOSTS': 'shop.example.dev', 'PASSWORD': 'pa$$$$word'})
            self.assertEqual(set(written['services']), {'web', 'api'})
            self.assertEqual(override.path.stat().st_mode & 0o777, 0o600)
