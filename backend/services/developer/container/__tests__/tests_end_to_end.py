"""One real container, one real repository, no model.

Everything else in this package runs against a fake engine, and a fake
engine cannot be wrong in the ways that actually happened. Nine
failures reached a real run this session and none of them reached a
test: a bind mount the daemon refuses, a field renamed out from under
its only caller, cleanup that ran for one exception and not the rest,
a stripped newline that made a patch corrupt, merged streams that
would have put git's chatter inside a diff, and a list call that
answered "empty" when it meant "I could not ask".

Every one is a seam, and a seam is what a mock replaces. So this
starts a container, gives it a repository, and drives the git surface
end to end — deliberately without asking the agent anything, because
the model is the slow, expensive, non-deterministic part and is not
where any of those failures were.

Skipped unless there is a runtime to talk to and a writable workspace
to put a repository in, which means it runs on the codebase worker and
nowhere else. A skip here is not a pass: if this never runs, the gap
it exists to close is still open.
"""

from __future__ import annotations

import functools
import os
import shutil
import subprocess
import threading
import uuid
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from django.test import SimpleTestCase

from services.developer.container import (
    AgentSandbox,
    ContainerEngine,
    ContainerError,
    SandboxRef,
)

WORKSPACE = Path(os.environ.get('CODEBASE_WORKSPACE', '/workspace'))
#: How a sandbox reaches this process on its network. A sandbox mounts
#: nothing of ours and clones over HTTP, so the test repository is
#: served from here, the way the git gate serves a real one.
SELF_HOST = os.environ.get('E2E_SELF_HOST', 'codebase-explorer')


def _runtime_ready() -> bool:
    """Whether this process can start containers and write a source
    repository for one to clone."""
    if not os.access(WORKSPACE, os.W_OK):
        return False
    try:
        ContainerEngine.default().find('blacksmith.sandbox', 'agent-run')
    except Exception:
        return False
    return True


REASON = (
    'needs a reachable container runtime and a writable workspace — '
    'run this on the codebase worker'
)


class _Repo:
    """A small real repository, served over HTTP for a sandbox to clone."""

    def __init__(self) -> None:
        self.path = WORKSPACE / f'e2e-{uuid.uuid4().hex[:8]}'
        self._server: ThreadingHTTPServer | None = None

    def make(self) -> str:
        self.path.mkdir(parents=True)
        self._git('init', '--initial-branch=main')
        self._git('config', 'user.email', 'e2e@blacksmithexp.dev')
        self._git('config', 'user.name', 'End To End')
        (self.path / 'README.md').write_text('first\n')
        self._git('add', '-A')
        self._git('commit', '-m', 'first')
        # A second branch, which a clone brings as `origin/feat/x`: the
        # shape a review of a pull request stands on.
        self._git('branch', 'feat/x')
        # Git's plain-HTTP protocol, which needs nothing but files.
        self._git('update-server-info')
        handler = functools.partial(SimpleHTTPRequestHandler, directory=str(self.path / '.git'))
        self._server = ThreadingHTTPServer(('0.0.0.0', 0), handler)
        threading.Thread(target=self._server.serve_forever, daemon=True).start()
        return f'http://{SELF_HOST}:{self._server.server_port}/'

    def remove(self) -> None:
        if self._server is not None:
            self._server.shutdown()
        shutil.rmtree(self.path, ignore_errors=True)

    def _git(self, *args: str) -> None:
        subprocess.run(
            ['git', '-C', str(self.path), *args],
            check=True, capture_output=True,
        )


class ContainerEndToEndTests(SimpleTestCase):
    """The container seam, against a daemon that can refuse."""

    def setUp(self) -> None:
        if not _runtime_ready():
            self.skipTest(REASON)
        self.repo = _Repo()
        self.source = self.repo.make()
        self.addCleanup(self.repo.remove)
        self.ref = SandboxRef(id=f'e2e-{uuid.uuid4().hex[:8]}')

    def sandbox(self) -> AgentSandbox:
        box = AgentSandbox.over(self.source, ref=self.ref)
        self.addCleanup(box.discard)
        return box

    # ── the seams ──────────────────────────────────────────────────

    def test_should_start_and_answer(self) -> None:
        """Create, address by name, and pass a health check. The
        renamed-field bug lived exactly here and every test patched
        over it."""
        box = self.sandbox()

        self.assertTrue(box.is_ready())
        self.assertIn(self.ref.container_name, box.handle.endpoint)

    def test_should_hold_a_clone_of_its_own(self) -> None:
        """Cloned over the network: nothing of the host's is mounted in."""
        box = self.sandbox()

        code, out = box._engine.run_in(
            box.handle, ['git', '-C', str(box.cwd), 'log', '--oneline'],
        )

        self.assertEqual(code, 0, out)
        self.assertIn('first', out)

    def test_should_see_every_branch_of_the_remote(self) -> None:
        """A review stands on `origin/<branch>`, which the clone brings."""
        box = self.sandbox()

        box.checkout('origin/feat/x')
        code, out = box._engine.run_in(
            box.handle,
            ['git', '-C', str(box.cwd), 'rev-parse', '--abbrev-ref', 'HEAD'],
        )

        self.assertEqual(code, 0, out)

    def test_should_hand_back_a_patch_that_applies(self) -> None:
        """The bug this covers reached a worker: output was stripped,
        and a diff without its trailing newline is corrupt by
        definition — reported as "corrupt patch at line 453"."""
        box = self.sandbox()
        base = box.head_sha()
        box._engine.run_in(
            box.handle,
            ['sh', '-c', f'echo changed >> {box.cwd}/README.md'],
        )

        sha = box.commit_work('e2e', author='E2E', email='e2e@x.dev')
        patch = box.diff_from(base)

        self.assertTrue(sha)
        self.assertTrue(patch.endswith('\n'), repr(patch[-40:]))
        self.assertIn('changed', patch)
        self._applies(patch)

    def test_should_report_nothing_when_nothing_changed(self) -> None:
        """An honest ending, and the one that must not look like a
        patch missing a newline."""
        box = self.sandbox()

        self.assertEqual(
            box.commit_work('e2e', author='E2E', email='e2e@x.dev'), '',
        )

    def test_should_be_gone_after_discard(self) -> None:
        box = self.sandbox()
        engine = box._engine

        box.discard()

        self.assertEqual(engine.find('blacksmith.sandbox.id', self.ref.id), [])

    def test_should_not_leave_one_behind_when_it_cannot_come_up(
        self,
    ) -> None:
        """A container is already running by the time the health wait
        starts. Anything getting past without removing it leaks
        something nothing will ask about again."""
        engine = ContainerEngine.default()
        ref = SandboxRef(id=f'e2e-{uuid.uuid4().hex[:8]}')

        with self.assertRaises(Exception):
            AgentSandbox.over(
                f'http://{SELF_HOST}:1/definitely-not-a-repository',
                ref=ref, engine=engine,
            )

        self.assertEqual(engine.find('blacksmith.sandbox.id', ref.id), [])

    # ── helpers ────────────────────────────────────────────────────

    def _applies(self, patch: str) -> None:
        """The patch has to survive the trip out and land on a tree
        the worker holds — which is the half the container never
        sees."""
        landing = self.repo.path.parent / f'{self.repo.path.name}-landing'
        subprocess.run(
            ['git', 'clone', '--no-hardlinks', str(self.repo.path),
             str(landing)],
            check=True, capture_output=True,
        )
        self.addCleanup(shutil.rmtree, landing, True)
        applied = subprocess.run(
            ['git', '-C', str(landing), 'apply', '--whitespace=nowarn', '-'],
            input=patch.encode('utf-8'), capture_output=True,
        )
        self.assertEqual(
            applied.returncode, 0,
            applied.stderr.decode('utf-8', 'replace'),
        )
