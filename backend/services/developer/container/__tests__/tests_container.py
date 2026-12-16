"""Tests for the ephemeral sandbox.

The engine is the effect boundary, so a fake one puts every path here
within reach of a unit test: what gets mounted and capped, what
happens when a container never comes up, and that the thing is gone
afterwards whatever the caller did inside it.
"""

from __future__ import annotations

import os
import pathlib
from pathlib import Path
from unittest import mock

from django.test import SimpleTestCase

from services.developer.container import (
    AgentSandbox,
    ContainerError,
    ContainerHandle,
    ContainerSpec,
    ContainerSystem,
    DockerEngine,
    SandboxRef,
)
from services.developer.container.ref import ID_LABEL, OWNER_LABEL
from services.developer.container.spec import WORK_TREE

REF = SandboxRef(id='row-7')

CLONE_URL = 'http://backend:8000/git-gate/tok/acme/atlas.git'


class _FakeEngine:
    """Records what it was asked for and answers plausibly."""

    def __init__(self, *, fails: bool = False, existing=(), has_tree: bool = False) -> None:
        self.ran: list[list[str]] = []
        self.created: list[ContainerSpec] = []
        self.removed: list[str] = []
        self.removed_disks: list[str] = []
        self._has_tree = has_tree
        self.searched: list[tuple[str, str]] = []
        self._existing = list(existing)
        self._fails = fails

    def create(self, spec: ContainerSpec) -> ContainerHandle:
        if self._fails:
            raise ContainerError('no daemon')
        self.created.append(spec)
        return ContainerHandle(
            id='abc123', name=spec.name,
            endpoint=f'http://{spec.name}:{spec.port}',
        )

    def remove(self, handle: ContainerHandle) -> None:
        self.removed.append(handle.id)

    def logs(self, handle: ContainerHandle, *, tail: int = 50) -> str:
        return 'it died'

    def run_in(self, handle, argv, *, timeout: int = 600):
        if argv[0] == 'test':
            return (0 if self._has_tree else 1), ''
        self.ran.append(argv)
        return 0, ''

    def disks(self, *, sized: bool = True) -> dict[str, int]:
        return {}

    def install_toolchains(self, specs: list[str]) -> list[str]:
        self.installed_toolchains = specs
        return specs

    def remove_disk(self, ref_id: str) -> None:
        self.removed_disks.append(ref_id)

    def find(self, label: str, value: str) -> list[ContainerHandle]:
        self.searched.append((label, value))
        return list(self._existing)


def _sandbox(engine, *, ready=True, **kwargs) -> AgentSandbox:
    kwargs.setdefault('spec', ContainerSpec(image='img', name='n'))
    with mock.patch.object(AgentSandbox, 'is_ready', return_value=ready):
        return AgentSandbox.over(CLONE_URL, ref=REF, engine=engine, **kwargs)


class SandboxLifetimeTests(SimpleTestCase):
    def test_should_clone_from_the_url_it_was_given(self) -> None:
        """The git gate: nothing of the host's is mounted in."""
        engine = _FakeEngine()

        _sandbox(engine)

        clone, = [a for a in engine.ran if 'clone' in a]
        self.assertIn(CLONE_URL, clone)
        self.assertIn('core.hooksPath=/dev/null', clone)

    def test_should_clone_the_code_into_the_container(self) -> None:
        """The step that makes a sandbox isolated rather than merely
        private: until the tree is the container's own, it is shared
        state two runs can collide over."""
        engine = _FakeEngine()

        box = _sandbox(engine)

        clone, = [a for a in engine.ran if 'clone' in a]
        self.assertEqual(clone[0], 'git')
        self.assertEqual(clone[-1], str(box.cwd))

    def test_should_clone_rather_than_copy(self) -> None:
        """A review wants `git log` and a merge base, and a directory
        of files is not a repository."""
        engine = _FakeEngine()

        _sandbox(engine)

        self.assertIn('clone', engine.ran[0])

    def test_should_remove_the_container_when_the_clone_fails(
        self,
    ) -> None:
        engine = _FakeEngine()
        engine.run_in = lambda *a, **k: (1, 'fatal: repository not found')

        with self.assertRaises(ContainerError):
            _sandbox(engine)

        self.assertEqual(engine.removed, ['abc123'])

    def test_should_say_github_refused_the_repository_when_it_did(self) -> None:
        from services.developer.container.errors import RepoAccessRefused

        engine = _FakeEngine()
        engine.run_in = lambda *a, **k: (128, "remote: Repository not found.\nfatal: repository 'http://backend:8000/git-gate/x/' not found")

        with self.assertRaises(RepoAccessRefused):
            _sandbox(engine)

    def test_should_tell_github_catching_up_from_a_refusal(self) -> None:
        from services.developer.container.errors import RepoNotReady

        engine = _FakeEngine()
        engine.run_in = lambda *a, **k: (128, f'remote: {RepoNotReady.GATE_SAYS}\nfatal: unable to access the gate')

        with self.assertRaises(RepoNotReady):
            _sandbox(engine)

    def test_should_leave_any_other_clone_failure_as_it_was(self) -> None:
        from services.developer.container.errors import RepoAccessRefused

        engine = _FakeEngine()
        engine.run_in = lambda *a, **k: (1, 'fatal: early EOF')

        with self.assertRaises(ContainerError) as raised:
            _sandbox(engine)

        self.assertNotIsInstance(raised.exception, RepoAccessRefused)

    def test_should_label_so_a_stray_can_be_found(self) -> None:
        """A worker killed mid-run takes its cleanup with it, and
        nothing else will ever ask about that container."""
        engine = _FakeEngine()

        _sandbox(engine)

        labels = dict(engine.created[0].labels)
        self.assertEqual(labels[OWNER_LABEL], 'agent-run')
        self.assertEqual(labels[ID_LABEL], 'row-7')

    def test_should_name_the_container_after_the_job(self) -> None:
        """Derived rather than chosen, so two attempts at the same
        work cannot quietly end up with two containers."""
        engine = _FakeEngine()

        _sandbox(engine)

        self.assertEqual(engine.created[0].name, REF.container_name)

    def test_should_clear_a_container_left_by_an_earlier_attempt(
        self,
    ) -> None:
        """One sandbox per job. Something a crashed run left behind
        must not refuse the next one forever."""
        stray = ContainerHandle(id='old', name='bsx-row-7')
        engine = _FakeEngine(existing=[stray])

        _sandbox(engine)

        self.assertIn('old', engine.removed)
        self.assertIn((ID_LABEL, 'row-7'), engine.searched)

    def test_should_point_the_agent_at_the_container(self) -> None:
        engine = _FakeEngine()

        box = _sandbox(engine)

        self.assertEqual(str(box.cwd), WORK_TREE)

    def test_should_discard_the_container_on_the_way_out(self) -> None:
        engine = _FakeEngine()

        with _sandbox(engine):
            self.assertEqual(engine.removed, [])

        self.assertEqual(engine.removed, ['abc123'])
        self.assertEqual(engine.removed_disks, [REF.id])

    def test_should_work_on_the_rows_own_volume(self) -> None:
        engine = _FakeEngine()

        _sandbox(engine)

        self.assertEqual(engine.created[0].disk, REF.disk_name)

    def test_should_keep_the_volume_when_suspended(self) -> None:
        engine = _FakeEngine()

        _sandbox(engine).suspend()

        self.assertEqual((engine.removed, engine.removed_disks), (['abc123'], []))

    def test_should_carry_on_a_kept_tree_instead_of_cloning(self) -> None:
        """A suspended box resuming: its volume already holds the clone."""
        engine = _FakeEngine(has_tree=True)

        _sandbox(engine)

        self.assertFalse(any('clone' in argv for argv in engine.ran))
        self.assertTrue(any('fetch' in argv for argv in engine.ran))
        self.assertTrue(any(argv[-2:] == ['origin', CLONE_URL] for argv in engine.ran))

    def test_should_discard_even_when_the_body_raises(self) -> None:
        """A container left running outlives the run that made it and
        is the next one's problem."""
        engine = _FakeEngine()

        with self.assertRaises(RuntimeError):
            with _sandbox(engine):
                raise RuntimeError('the query blew up')

        self.assertEqual(engine.removed, ['abc123'])

    def test_should_remove_a_container_that_never_came_up(self) -> None:
        """Otherwise a sandbox that failed its health check is left
        running with nobody holding a handle to it."""
        engine = _FakeEngine()

        with self.assertRaises(ContainerError):
            with mock.patch.object(
                AgentSandbox, 'wait_until_ready',
                side_effect=ContainerError('never answered'),
            ):
                AgentSandbox.over(
                    CLONE_URL, ref=REF, engine=engine,
                    spec=ContainerSpec(image='img', name='n'),
                )

        self.assertEqual(engine.removed, ['abc123'])

    def test_should_not_hand_back_a_sandbox_it_could_not_start(
        self,
    ) -> None:
        with self.assertRaises(ContainerError):
            _sandbox(_FakeEngine(fails=True))

    def test_should_sweep_only_jobs_that_are_not_running(self) -> None:
        """A sweep that removed everything it found would be
        indistinguishable from killing the run next door."""
        live = ContainerHandle(
            id='live', name='a', labels=((ID_LABEL, 'run-9'),),
        )
        stray = ContainerHandle(
            id='stray', name='b', labels=((ID_LABEL, 'run-1'),),
        )
        engine = _FakeEngine(existing=[live, stray])

        removed = AgentSandbox.sweep(keep={'run-9'}, engine=engine)

        self.assertEqual(removed, 1)
        self.assertEqual(engine.removed, ['stray'])

    def test_should_discard_by_job_without_a_handle(self) -> None:
        """A worker that restarted mid-run has no handle left, and
        the container is still running."""
        stray = ContainerHandle(id='orphan', name='bsx-row-7')
        engine = _FakeEngine(existing=[stray])

        self.assertEqual(AgentSandbox.discard_for(REF, engine=engine), 1)
        self.assertEqual(engine.removed, ['orphan'])


class SandboxCredentialTests(SimpleTestCase):
    def test_should_carry_no_credential_even_when_the_worker_holds_one(
        self,
    ) -> None:
        """The agent may run anything, so nothing in its environment may
        be worth printing. It reaches the model through the model gate."""
        with mock.patch.dict(
            'os.environ', {'CLAUDE_CODE_AUTH_TOKEN': 'sk-test'}, clear=True,
        ):
            env = dict(AgentSandbox.default_spec().env)

        self.assertEqual(env, {'SANDBOXED': '1'})


class DockerOptionTests(SimpleTestCase):
    """The Docker keywords are a pure function of the spec, which is
    the half worth asserting without a daemon."""

    def _options(self, **over) -> dict:
        spec = ContainerSpec(
            image='img', name='run-7',
            env=(('K', 'v'),), labels=(('a', 'b'),), **over,
        )
        return DockerEngine(
            client=object(), network='net',
        ).run_options(spec)

    def test_should_cap_cpu_and_memory(self) -> None:
        """An agent run is minutes of CPU and gigabytes of memory, and
        one allowed to take all of both starves its neighbours."""
        options = self._options(cpus=1.5, memory_mb=2048)

        self.assertEqual(options['nano_cpus'], 1_500_000_000)
        self.assertEqual(options['mem_limit'], '2048m')

    def test_should_give_the_agent_inside_its_token(self) -> None:
        """Every sandbox shares a network; the token is what stops one
        sandbox driving another's agent."""
        options = self._options(sidecar_token='t' * 64)

        self.assertEqual(options['environment'], {'K': 'v', 'SIDECAR_TOKEN': 't' * 64})

    def test_should_refuse_privilege_escalation(self) -> None:
        """It runs code out of a repository we do not control."""
        self.assertEqual(
            self._options()['security_opt'], ['no-new-privileges'],
        )

    def test_should_mount_nothing_of_the_hosts(self) -> None:
        """The tree is cloned through the git gate, so no checkout,
        and no other project's, is within the container's reach."""
        self.assertNotIn('volumes', self._options())

    def test_should_take_the_network_from_the_engine(self) -> None:
        """Docker joins a network, Kubernetes has a namespace and a
        Service. The spec is asked neither."""
        self.assertEqual(self._options()['network'], 'net')
        self.assertNotIn('network', DockerEngine(
            client=object(),
        ).run_options(ContainerSpec(image='i', name='n')))


class PortabilityTests(SimpleTestCase):
    """The properties a second engine has to preserve. They are here
    so that a Kubernetes implementation has something to be measured
    against rather than a paragraph to interpret."""

    def test_should_keep_the_address_with_the_engine(self) -> None:
        """A Pod has no name that resolves the way a container's does,
        so the endpoint is the engine's answer, not a format string
        anybody else may apply."""
        handle = ContainerHandle(
            id='x', name='run-7', endpoint='http://10.1.2.3:8766',
        )

        self.assertEqual(handle.endpoint, 'http://10.1.2.3:8766')

    def test_should_keep_docker_words_out_of_the_spec(self) -> None:
        """Every field has to mean something to all three runtimes."""
        fields = set(ContainerSpec.__dataclass_fields__)

        self.assertFalse(
            fields & {'network', 'mounts', 'volumes', 'security_opt'},
        )

    def test_should_state_resources_in_neutral_units(self) -> None:
        """Docker reads `4g`, Kubernetes reads `4Gi`. Neither string
        belongs in a caller."""
        spec = ContainerSpec(image='i', name='n')

        self.assertIsInstance(spec.memory_mb, int)
        self.assertIsInstance(spec.cpus, float)


class SandboxRefTests(SimpleTestCase):
    def test_should_derive_a_stable_name(self) -> None:
        """Two attempts for the same row ask for the same container."""
        self.assertEqual(
            SandboxRef('row-7').container_name,
            SandboxRef('row-7').container_name,
        )

    def test_should_separate_rows(self) -> None:
        self.assertNotEqual(
            SandboxRef('row-7').container_name,
            SandboxRef('row-8').container_name,
        )

    def test_should_make_an_id_safe_for_a_container_name(self) -> None:
        self.assertEqual(
            SandboxRef('pr/12 #3').container_name, 'bsx-pr-12-3',
        )

    def test_should_stay_within_the_name_limit(self) -> None:
        self.assertLessEqual(len(SandboxRef('x' * 200).container_name), 63)

    def test_should_carry_callers_context_as_labels(self) -> None:
        """Readable from `docker ps`, opaque to this package."""
        labels = dict(SandboxRef('r', extra=(('task', 'ATL-7'),)).labels)

        self.assertEqual(labels['task'], 'ATL-7')
        self.assertEqual(labels[ID_LABEL], 'r')

    def test_should_not_name_the_kinds_of_work_it_serves(self) -> None:
        """One container serves an implementation and the review that
        follows it, so a container does not have a kind at all."""
        source = (
            pathlib.Path(__file__).resolve().parent.parent / 'ref.py'
        ).read_text()

        self.assertNotIn("'review'", source)
        self.assertNotIn("'implement'", source)


class ImageTests(SimpleTestCase):
    def test_should_not_guess_an_image(self) -> None:
        """Which image to run is a role in the caller's vocabulary
        resolving to a tag in the caller's registry. A default here
        would be that name written down in a second place."""
        self.assertEqual(AgentSandbox.default_spec().image, '')

    def test_should_refuse_to_start_without_one(self) -> None:
        """On the engine that reads it. The daemon's own complaint
        about a blank image is a puzzling parse error about a name."""
        with self.assertRaises(ContainerError):
            DockerEngine(client=object()).create(
                ContainerSpec(image='', name='n'),
            )

    def test_should_not_demand_one_where_it_is_not_read(self) -> None:
        """A launcher decides the image from the role it is given, so
        asking a caller for one would be asking for something nobody
        reads."""
        box = _sandbox(_FakeEngine(), spec=ContainerSpec(name='n'))

        self.assertTrue(box.handle.id)


class HealthCheckTests(SimpleTestCase):
    """Where the health poll actually goes.

    Every other test patches `is_ready`, so nothing exercised the one
    line that builds the URL — and it went on naming a field that had
    been renamed, which only a real container revealed.
    """

    def test_should_poll_the_endpoint_the_engine_gave(self) -> None:
        box = _sandbox(_FakeEngine())
        opened: list[str] = []

        with mock.patch(
            'services.developer.container.sandbox.urllib.request.urlopen',
            side_effect=lambda url, **_: opened.append(url) or _Response(),
        ):
            self.assertTrue(box.is_ready())

        self.assertEqual(opened, [f'{box.handle.endpoint}/health'])

    def test_should_read_a_refused_connection_as_not_ready(self) -> None:
        """A container that is running but not yet listening is the
        ordinary case for the first second or two."""
        box = _sandbox(_FakeEngine())

        with mock.patch(
            'services.developer.container.sandbox.urllib.request.urlopen',
            side_effect=OSError('connection refused'),
        ):
            self.assertFalse(box.is_ready())


class _Response:
    status = 200

    def __enter__(self):
        return self

    def __exit__(self, *_):
        return False


class StartupFailureTests(SimpleTestCase):
    def test_should_remove_the_container_on_any_failure(self) -> None:
        """Not just the expected one. A container is already running
        by the time the health wait starts, and anything getting past
        without removing it leaks something nothing will ask about."""
        engine = _FakeEngine()

        with self.assertRaises(RuntimeError):
            with mock.patch.object(
                AgentSandbox, 'wait_until_ready',
                side_effect=RuntimeError('something unforeseen'),
            ):
                AgentSandbox.over(
                    CLONE_URL, ref=REF, engine=engine,
                    spec=ContainerSpec(image='img', name='n'),
                )

        self.assertEqual(engine.removed, ['abc123'])


class WorkInsideTests(SimpleTestCase):
    """Committing in the container, and getting the change back out."""

    def _box(self, engine):
        return _sandbox(engine)

    @staticmethod
    def _with_work(engine):
        """An engine whose tree has something staged to commit."""
        ran = engine.run_in

        def run_in(handle, argv, **kwargs):
            if argv[:2] == ['sh', '-c'] and 'diff --cached --quiet' in argv[2]:
                engine.ran.append(argv)
                return 1, ''
            return ran(handle, argv, **kwargs)

        engine.run_in = run_in
        return engine

    def test_should_commit_at_the_working_tree(self) -> None:
        """Never wherever the container happened to start."""
        engine = self._with_work(_FakeEngine())
        box = self._box(engine)
        engine.ran.clear()

        box.commit_work('ATL-7: do it', author='Tunde', email='t@x.dev')

        for argv in engine.ran:
            self.assertIn(WORK_TREE, argv)

    def test_should_commit_without_the_repositorys_hooks(self) -> None:
        """A lint or commitlint hook the agent's install set must not throw
        the whole run's work away at the end."""
        engine = self._with_work(_FakeEngine())
        box = self._box(engine)
        engine.ran.clear()

        box.commit_work('ATL-7: do it', author='Tunde', email='t@x.dev')

        commit = next(argv for argv in engine.ran if 'commit' in argv)
        self.assertIn('core.hooksPath=/dev/null', commit)
        self.assertIn('--no-verify', commit)

    def test_should_say_so_when_git_refuses_the_commit(self) -> None:
        """Not answer as if nothing had changed."""
        engine = self._with_work(_FakeEngine())
        box = self._box(engine)
        ran = engine.run_in
        engine.run_in = lambda handle, argv, **kw: (1, 'fatal: nope') if 'commit' in argv else ran(handle, argv, **kw)

        with self.assertRaises(ContainerError):
            box.commit_work('m', author='A', email='a@x.dev')

    def test_should_commit_past_a_failing_hook_in_a_real_repository(self) -> None:
        """The same commands, run by a real git over a tree whose hooks
        refuse every commit, the way husky leaves one."""
        import subprocess
        import tempfile

        with tempfile.TemporaryDirectory() as tree:
            subprocess.run(['git', '-C', tree, 'init', '-q'], check=True)
            hooks = Path(tree, '.husky')
            hooks.mkdir()
            for hook in ('pre-commit', 'commit-msg'):
                Path(hooks, hook).write_text('#!/bin/sh\nexit 1\n')
                Path(hooks, hook).chmod(0o755)
            subprocess.run(['git', '-C', tree, 'config', 'core.hooksPath', '.husky'], check=True)
            Path(tree, 'app.py').write_text('print(1)\n')

            engine = _FakeEngine()
            box = self._box(engine)

            def real(handle, argv, **_):
                done = subprocess.run([part.replace(WORK_TREE, tree) for part in argv], capture_output=True, text=True)
                return done.returncode, done.stdout + done.stderr

            engine.run_in = real

            sha = box.commit_work('ATL-7: do it', author='Tunde', email='t@x.dev')
            self.assertTrue(sha)
            self.assertEqual(box.commit_work('again', author='Tunde', email='t@x.dev'), '')

    def test_should_take_the_code_graph_back_out_after_staging(self) -> None:
        engine = _FakeEngine()
        box = self._box(engine)
        engine.ran.clear()

        box.commit_work('ATL-7: do it', author='Tunde', email='t@x.dev')

        verbs = [argv[3] for argv in engine.ran]
        self.assertEqual(verbs[:2], ['add', 'rm'])
        self.assertEqual(engine.ran[1][-1], '.code-review-graph')

    def _staged_by_commit_work(self, *, repo_ignore: str) -> list[str]:
        """What a real git stages with the two commands `commit_work` runs."""
        import subprocess
        import tempfile

        with tempfile.TemporaryDirectory() as tree:
            git = ['git', '-C', tree]
            subprocess.run([*git, 'init', '-q'], check=True)
            Path(tree, '.gitignore').write_text(repo_ignore)
            Path(tree, 'app.py').write_text('print(1)\n')
            Path(tree, '.code-review-graph').mkdir()
            Path(tree, '.code-review-graph', '.gitignore').write_text('*\n')
            Path(tree, '.code-review-graph', 'graph.db').write_bytes(b'db')
            subprocess.run([*git, 'add', '--all'], check=True)
            subprocess.run([*git, 'rm', '-r', '-q', '--cached', '--ignore-unmatch', '--', '.code-review-graph'], check=True)
            return sorted(subprocess.run(
                [*git, 'diff', '--cached', '--name-only'], capture_output=True, text=True,
            ).stdout.split())

    def test_should_stage_the_work_when_the_graph_ignores_itself(self) -> None:
        """The usual case, and the one that broke: git refused to add at all."""
        self.assertEqual(self._staged_by_commit_work(repo_ignore='node_modules/\n'), ['.gitignore', 'app.py'])

    def test_should_leave_the_graph_out_even_when_the_repository_lets_it_back_in(self) -> None:
        self.assertEqual(
            self._staged_by_commit_work(repo_ignore='!.code-review-graph/\n!.code-review-graph/*\n'),
            ['.gitignore', 'app.py'],
        )

    def test_should_commit_in_the_teammates_name(self) -> None:
        engine = self._with_work(_FakeEngine())
        box = self._box(engine)
        engine.ran.clear()

        box.commit_work('ATL-7: do it', author='Tunde', email='t@x.dev')

        joined = [' '.join(argv) for argv in engine.ran]
        self.assertTrue(any('user.name=Tunde' in one for one in joined))

    def test_should_answer_empty_when_there_was_nothing_to_commit(
        self,
    ) -> None:
        """A run that read the code and found the ticket already
        satisfied has done its job."""
        engine = _FakeEngine()
        box = self._box(engine)
        engine.ran.clear()

        self.assertEqual(
            box.commit_work('m', author='A', email='a@x.dev'), '',
        )
        self.assertFalse(any('commit' in argv for argv in engine.ran))

    def test_should_take_the_patch_as_a_range(self) -> None:
        """`base..HEAD` says what this run did; a diff of uncommitted
        changes says what the tree happens to look like now."""
        engine = _FakeEngine()
        box = self._box(engine)
        engine.ran.clear()

        box.diff_from('main')

        argv, = engine.ran
        self.assertIn('main..HEAD', argv)
        self.assertIn('--binary', argv)


class PatchIntegrityTests(SimpleTestCase):
    """What comes back has to still be a patch.

    A real run got all the way to the worker applying it and failed
    with "corrupt patch at line 453" — because the output had been
    stripped, and a diff without its trailing newline is corrupt by
    definition.
    """

    def test_should_keep_the_trailing_newline(self) -> None:
        engine = _FakeEngine()
        engine.run_in = lambda *a, **k: (0, 'diff --git a/x b/x\n+one\n')
        box = _sandbox(engine)

        self.assertTrue(box.diff_from('main').endswith('\n'))

    def test_should_give_a_patch_one_if_it_lost_it(self) -> None:
        engine = _FakeEngine()
        engine.run_in = lambda *a, **k: (0, 'diff --git a/x b/x\n+one')
        box = _sandbox(engine)

        self.assertEqual(box.diff_from('main')[-5:], '+one\n')

    def test_should_leave_an_empty_patch_empty(self) -> None:
        """No change is not a patch missing a newline."""
        engine = _FakeEngine()
        engine.run_in = lambda *a, **k: (0, '')
        box = _sandbox(engine)

        self.assertEqual(box.diff_from('main'), '')


class ExecStreamTests(SimpleTestCase):
    """stdout and stderr, kept apart.

    Merged, git's chatter lands in the middle of a diff — and a patch
    with a progress line through it is a corrupt patch.
    """

    class _Result:
        def __init__(self, code, out, err):
            self.exit_code = code
            self.output = (out, err)

    def _engine(self, result):
        client = mock.MagicMock()
        client.containers.get.return_value.exec_run.return_value = result
        return DockerEngine(client=client)

    def test_should_return_only_stdout_on_success(self) -> None:
        engine = self._engine(
            self._Result(0, b'diff --git a/x b/x\n', b'warning: noise\n'),
        )

        code, output = engine.run_in(
            ContainerHandle(id='c', name='n'), ['git', 'diff'],
        )

        self.assertEqual(code, 0)
        self.assertEqual(output, 'diff --git a/x b/x\n')

    def test_should_return_stderr_when_it_failed(self) -> None:
        """Why it failed is what the caller needs to report."""
        engine = self._engine(self._Result(1, b'', b'fatal: no such ref\n'))

        code, output = engine.run_in(
            ContainerHandle(id='c', name='n'), ['git', 'diff'],
        )

        self.assertEqual(code, 1)
        self.assertIn('no such ref', output)

    def test_should_not_strip_what_it_returns(self) -> None:
        engine = self._engine(self._Result(0, b'line\n', b''))

        _, output = engine.run_in(
            ContainerHandle(id='c', name='n'), ['git', 'diff'],
        )

        self.assertEqual(output, 'line\n')


class BranchAccessTests(SimpleTestCase):
    """Every branch on GitHub, inside the container, through the gate."""

    def test_should_have_every_branch_from_the_clone_itself(self) -> None:
        """A clone from the remote brings every branch as
        `origin/<branch>`, so nothing more is fetched to start."""
        engine = _FakeEngine()

        _sandbox(engine)

        self.assertEqual([a for a in engine.ran if 'fetch' in a], [])

    def test_should_bring_every_branch_up_to_date_when_kept(self) -> None:
        engine = _FakeEngine()
        box = _sandbox(engine)
        engine.ran.clear()

        box.fetch_all()

        fetch, = engine.ran
        self.assertIn('origin', fetch)
        self.assertIn('+refs/heads/*:refs/remotes/origin/*', fetch)

    def test_should_check_out_detached_and_forced(self) -> None:
        """Nothing in a container commits to a named branch, and a
        tree a previous operation left dirty must not refuse the
        next — this container serves a whole ticket."""
        engine = _FakeEngine()
        box = _sandbox(engine)
        engine.ran.clear()

        box.checkout('origin/feat/x')

        argv, = engine.ran
        self.assertEqual(argv[-4:], ['checkout', '--force', '--detach',
                                     'origin/feat/x'])


class BlindnessTests(SimpleTestCase):
    """A runtime that cannot be asked is not a runtime with nothing
    in it.

    `find` used to log and return `[]`, which made those two
    indistinguishable — and a reconciler run where the daemon was
    unreachable duly concluded every container was gone and marked
    live work lost.
    """

    def test_should_raise_rather_than_answer_empty(self) -> None:
        client = mock.MagicMock()
        client.containers.list.side_effect = OSError('no socket')

        with self.assertRaises(ContainerError):
            DockerEngine(client=client).find('k', 'v')

    def test_should_not_refuse_to_start_when_it_cannot_check(
        self,
    ) -> None:
        """Clearing an earlier attempt is best-effort: a runtime
        hiccup should not become a failed run."""
        engine = _FakeEngine()
        engine.find = mock.Mock(side_effect=ContainerError('unreachable'))

        box = _sandbox(engine)

        self.assertTrue(box.handle.id)


class ContinueBranchTests(SimpleTestCase):
    """A fresh container standing on the ticket's pushed branch."""

    def _box(self, merge_base_code: int):
        engine = _FakeEngine()
        box = _sandbox(engine)
        engine.ran.clear()

        def run_in(handle, argv, *, timeout: int = 600):
            engine.ran.append(argv)
            return (merge_base_code, '') if 'merge-base' in argv else (0, '')

        engine.run_in = run_in
        return box, engine

    def test_should_move_onto_a_branch_it_does_not_hold(self) -> None:
        box, engine = self._box(merge_base_code=1)

        self.assertTrue(box.continue_branch('feat/atl-7'))
        self.assertIn(['git', '-C', WORK_TREE, 'checkout', '--force', '--detach', 'origin/feat/atl-7'], engine.ran)

    def test_should_stay_on_a_tree_that_already_holds_the_branch(self) -> None:
        box, engine = self._box(merge_base_code=0)

        self.assertFalse(box.continue_branch('feat/atl-7'))
        self.assertFalse(any('checkout' in argv for argv in engine.ran))

    def test_should_stay_where_it_is_when_the_branch_was_never_pushed(self) -> None:
        box, _ = self._box(merge_base_code=128)

        self.assertFalse(box.continue_branch('feat/atl-7'))


class HasPushedTests(SimpleTestCase):
    """Whether GitHub already has the tree, as git last saw it, asked of nobody."""

    def _box(self, code: int):
        engine = _FakeEngine()
        box = _sandbox(engine)
        engine.ran.clear()
        engine.run_in = lambda handle, argv, *, timeout=600: (engine.ran.append(argv), (code, ''))[1]
        return box, engine

    def test_should_say_so_when_the_branch_is_where_the_tree_is(self) -> None:
        box, engine = self._box(0)

        self.assertTrue(box.has_pushed('feat/atl-7'))
        self.assertEqual(engine.ran[0][-2:], [WORK_TREE, 'feat/atl-7'])

    def test_should_say_not_when_the_branch_is_behind_or_unknown(self) -> None:
        box, _ = self._box(1)

        self.assertFalse(box.has_pushed('feat/atl-7'))


class BranchOnGitHubTests(SimpleTestCase):
    """Whether GitHub has a branch now, told apart from not being able to ask."""

    def _box(self, code: int):
        engine = _FakeEngine()
        box = _sandbox(engine)
        engine.ran.clear()
        engine.run_in = lambda handle, argv, *, timeout=600: (engine.ran.append(argv), (code, ''))[1]
        return box, engine

    def test_should_ask_github_for_the_branch_alone(self) -> None:
        box, engine = self._box(0)

        self.assertTrue(box.branch_on_github('feat/atl-7'))
        self.assertEqual(engine.ran[0][-3:], ['--heads', 'origin', 'refs/heads/feat/atl-7'])

    def test_should_say_deleted_only_when_github_answered_it_has_none(self) -> None:
        self.assertFalse(self._box(2)[0].branch_on_github('feat/atl-7'))
        self.assertIsNone(self._box(128)[0].branch_on_github('feat/atl-7'))

    def test_should_know_a_copy_left_behind_by_a_deleted_branch(self) -> None:
        self.assertTrue(self._box(0)[0].knows_branch('feat/atl-7'))
        self.assertFalse(self._box(1)[0].knows_branch('feat/atl-7'))


class MergeInTests(SimpleTestCase):
    def _box(self, merge_code: int, conflicted: str = ''):
        engine = _FakeEngine()
        box = _sandbox(engine)
        engine.ran.clear()

        def run_in(handle, argv, **_):
            engine.ran.append(argv)
            if 'fetch' in argv:
                return (0, '')
            if 'merge' in argv:
                return (merge_code, 'CONFLICT')
            return (0, conflicted)

        engine.run_in = run_in
        return box, engine

    def test_should_merge_the_base_as_the_teammate(self) -> None:
        box, engine = self._box(0)

        self.assertEqual(box.merge_in('main', author='Tunde', email='t@x.dev'), [])
        merge = next(argv for argv in engine.ran if 'merge' in argv)
        self.assertIn('user.name=Tunde', merge)
        self.assertEqual(merge[-1], 'origin/main')

    def test_should_name_the_files_left_in_conflict(self) -> None:
        box, _ = self._box(1, 'api/views.py\napi/urls.py\n')

        self.assertEqual(box.merge_in('main', author='Tunde', email='t@x.dev'), ['api/views.py', 'api/urls.py'])

    def test_should_refuse_a_merge_git_would_not_make(self) -> None:
        """Unrelated histories fail with nothing in conflict, which is not a clean merge."""
        box, engine = self._box(128, '')

        with self.assertRaises(ContainerError):
            box.merge_in('main', author='Tunde', email='t@x.dev')
        self.assertTrue(any('--abort' in argv for argv in engine.ran))

    def test_should_say_it_could_not_when_the_base_will_not_fetch(self) -> None:
        engine = _FakeEngine()
        box = _sandbox(engine)
        engine.run_in = lambda *a, **k: (128, 'fatal')

        self.assertIsNone(box.merge_in('main', author='Tunde', email='t@x.dev'))


class PatchSinceTests(SimpleTestCase):
    def test_should_read_the_branch_change_from_where_it_left_the_base(self) -> None:
        engine = _FakeEngine()
        box = _sandbox(engine)
        engine.ran.clear()
        engine.run_in = lambda handle, argv, **k: (engine.ran.append(argv), (0, 'diff --git a/x b/x\n'))[1]

        self.assertEqual(box.patch_since('basesha'), 'diff --git a/x b/x\n')
        self.assertEqual(engine.ran[-1][-1], 'basesha...HEAD')

    def test_should_answer_nothing_when_git_will_not_say(self) -> None:
        engine = _FakeEngine()
        box = _sandbox(engine)
        engine.run_in = lambda *a, **k: (128, 'fatal: bad revision')

        self.assertEqual(box.patch_since('nope'), '')


class SystemTests(SimpleTestCase):
    def test_should_read_the_distribution_kernel_and_architecture(self) -> None:
        engine = _FakeEngine()
        engine.run_in = lambda *a, **k: (0, 'Debian GNU/Linux 12 (bookworm)\n6.10.14-linuxkit\naarch64\n')

        system = _sandbox(engine).system()

        self.assertEqual(
            (system.os_name, system.kernel, system.arch),
            ('Debian GNU/Linux 12 (bookworm)', '6.10.14-linuxkit', 'aarch64'),
        )

    def test_should_answer_nothing_when_it_cannot_be_read(self) -> None:
        engine = _FakeEngine()
        box = _sandbox(engine)

        def refuse(*_a, **_k):
            raise ContainerError('gone')

        engine.run_in = refuse

        self.assertEqual(box.system(), ContainerSystem())


class TreePathTests(SimpleTestCase):
    def test_should_name_a_file_from_the_trees_root(self) -> None:
        self.assertEqual(AgentSandbox.tree_path('/workspace/.worktrees/job/tree/api/views.py'), 'api/views.py')

    def test_should_name_nothing_outside_the_tree(self) -> None:
        self.assertEqual(AgentSandbox.tree_path('/tmp/scratch.py'), '')
        self.assertEqual(AgentSandbox.tree_path('/workspace/.worktrees/job/treehouse/x'), '')


class WorkOnTests(SimpleTestCase):
    def test_should_put_the_tree_on_a_branch_of_that_name(self) -> None:
        """A real git: from detached, the branch exists and HEAD is on it."""
        import subprocess
        import tempfile

        with tempfile.TemporaryDirectory() as tree:
            git = ['git', '-C', tree, '-c', 'user.name=T', '-c', 'user.email=t@x.dev']
            subprocess.run([*git, 'init', '-q'], check=True)
            subprocess.run([*git, 'commit', '-q', '--allow-empty', '-m', 'one'], check=True)
            subprocess.run([*git, 'checkout', '-q', '--detach'], check=True)
            engine = _FakeEngine()
            box = _sandbox(engine)
            engine.run_in = lambda handle, argv, **_: (lambda done: (done.returncode, done.stdout + done.stderr))(
                subprocess.run([part.replace(WORK_TREE, tree) for part in argv], capture_output=True, text=True),
            )

            box.work_on('feat/atl-7')

            head = subprocess.run([*git, 'symbolic-ref', '--short', 'HEAD'], capture_output=True, text=True).stdout.strip()
            self.assertEqual(head, 'feat/atl-7')


class ChangeSinceTests(SimpleTestCase):
    """An edit's file read back without touching the agent's index."""

    def _real(self, tree):
        import subprocess

        engine = _FakeEngine()
        box = _sandbox(engine)
        engine.run_in = lambda handle, argv, **_: (lambda done: (done.returncode, done.stdout + done.stderr))(
            subprocess.run([part.replace(WORK_TREE, tree) for part in argv], capture_output=True, text=True),
        )
        return box

    def test_should_read_a_new_and_a_changed_file_and_leave_the_index_alone(self) -> None:
        import subprocess
        import tempfile

        with tempfile.TemporaryDirectory() as tree:
            git = ['git', '-C', tree, '-c', 'user.name=T', '-c', 'user.email=t@x.dev']
            subprocess.run([*git, 'init', '-q'], check=True)
            Path(tree, 'app.py').write_text('a = 1\n')
            subprocess.run([*git, 'add', 'app.py'], check=True)
            subprocess.run([*git, 'commit', '-q', '-m', 'one'], check=True)
            base = subprocess.run([*git, 'rev-parse', 'HEAD'], capture_output=True, text=True).stdout.strip()
            Path(tree, 'app.py').write_text('a = 2\n')
            Path(tree, 'new.py').write_text('b = 1\n')
            box = self._real(tree)

            changed = box.change_since(base, 'app.py')
            added = box.change_since(base, 'new.py')
            staged = subprocess.run([*git, 'diff', '--cached', '--name-only'], capture_output=True, text=True).stdout

            self.assertEqual((changed.status, changed.additions, changed.deletions), ('modified', 1, 1))
            self.assertEqual((added.status, added.additions), ('added', 1))
            self.assertEqual(staged, '')



class LauncherRoleTests(SimpleTestCase):
    def test_should_ask_the_launcher_for_the_role_a_spec_is_labelled_with(self) -> None:
        from services.developer.container.launcher_engine import LauncherEngine
        from services.developer.container.ref import ROLE_LABEL

        self.assertEqual(LauncherEngine.role_for(ContainerSpec()), 'agent')
        self.assertEqual(LauncherEngine.role_for(ContainerSpec(labels=((ROLE_LABEL, 'scanner'),))), 'scanner')


class ToolchainTests(SimpleTestCase):
    MISSING = '{"java": [{"version": "21.0.13.1+2.0.LTS", "requested_version": "21", "installed": false}]}'

    def box(self, listing: str) -> tuple[AgentSandbox, _FakeEngine]:
        engine = _FakeEngine()
        box = _sandbox(engine)
        engine.ran.clear()
        engine.run_in = lambda handle, argv, *, timeout=600: (engine.ran.append(argv) or (0, listing if 'ls' in ' '.join(argv) else ''))
        return box, engine

    def test_should_install_what_the_tree_lacks_into_the_shared_toolchains(self) -> None:
        box, engine = self.box(self.MISSING)

        installed = box.provide_toolchains()

        self.assertEqual(installed, ['java@21.0.13.1+2.0.LTS'])
        self.assertEqual(engine.installed_toolchains, ['java@21.0.13.1+2.0.LTS'])
        self.assertEqual(engine.ran[-1], ['mise', 'reshim'])

    def test_should_install_nothing_when_nothing_is_missing(self) -> None:
        box, engine = self.box('{}')

        self.assertEqual(box.provide_toolchains(), [])
        self.assertFalse(hasattr(engine, 'installed_toolchains'))

    def test_should_default_java_only_where_a_tree_builds_with_it(self) -> None:
        import subprocess
        import tempfile

        from services.developer.container.toolchains import JAVA_DEFAULT

        for build_file, expected in (('backend/gradlew', True), ('package.json', False)):
            with self.subTest(build_file), tempfile.TemporaryDirectory() as tree, tempfile.TemporaryDirectory() as home:
                path = Path(tree, build_file)
                path.parent.mkdir(exist_ok=True)
                path.touch()

                subprocess.run(['sh', '-c', JAVA_DEFAULT, tree], env={**os.environ, 'HOME': home}, check=False)

                config = Path(home, '.config/mise/config.toml')
                self.assertEqual(config.exists(), expected)
                if expected:
                    self.assertEqual(config.read_text(), '[tools]\njava = "21"\n')

    def test_should_read_only_what_mise_answered(self) -> None:
        from services.developer.container.toolchains import Toolchains

        self.assertEqual(Toolchains.specs('not json'), [])
        self.assertEqual(Toolchains.specs('{"go": [{"requested_version": "1.22"}]}'), [])


class DependencyTests(SimpleTestCase):
    def test_should_install_each_folder_with_its_own_package_manager(self) -> None:
        from services.developer.container.dependencies import Dependencies

        steps = Dependencies.steps('./frontend/yarn.lock\n./frontend/package-lock.json\n./backend/requirements.txt\n./gradlew\n')

        self.assertEqual(steps, [
            ('.', './gradlew --no-daemon -q testClasses'),
            ('backend', 'python -m venv .venv && .venv/bin/pip install -q -r requirements.txt'),
            ('frontend', 'yarn install --frozen-lockfile'),
        ])

    def test_should_go_on_past_a_folder_that_failed(self) -> None:
        engine = _FakeEngine()
        box = _sandbox(engine)
        engine.ran.clear()

        def run_in(handle, argv, *, timeout=600):
            engine.ran.append(argv)
            if 'find' in argv[2]:
                return 0, './a/package-lock.json\n./b/package-lock.json\n'
            return (1, 'npm ERR!') if argv[-1].endswith('/a') else (0, '')

        engine.run_in = run_in

        self.assertEqual(box.install_dependencies(), 1)
        self.assertIn('node_modules/', engine.ran[0])


class SuspendTests(SimpleTestCase):
    def test_should_leave_no_credential_in_the_volume_it_keeps(self) -> None:
        """The gate's address carries a grant's token; a kept volume, its
        archive and a project's base must not."""
        from services.developer.container.sandbox import CLOSED_REMOTE

        engine = _FakeEngine()
        box = _sandbox(engine)
        engine.ran.clear()
        engine.remove = lambda handle: engine.ran.append(['removed'])

        box.suspend()

        close = engine.ran[0]
        self.assertEqual(close[-1], CLOSED_REMOTE)
        self.assertIn('FETCH_HEAD', close[2])
        self.assertIn('reflog expire', close[2])
        self.assertEqual(engine.ran[1], ['removed'])
