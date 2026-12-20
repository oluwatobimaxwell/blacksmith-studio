"""`AgentSandbox` — a private Claude Code, for one session.

Spin one up over a tree, ask it things, throw it away. That is the
whole object, and the three verbs are the reason it exists: today
every run shares one long-lived sidecar holding every project's source
and one credential, and the blast radius of anything going wrong there
is every tenant at once. A sandbox holds one tree and dies after.

It runs the same image the shared sidecar runs, so "everything Claude
Code needs" is a question already answered by
`backend/services/claude_code/Dockerfile`. What changes is lifetime and
what is mounted, not what is inside.

And because that image speaks the sidecar's HTTP contract,
`SidecarTransport` reaches it unmodified — it has always taken a URL.
So `sandbox.agent` is an ordinary `ClaudeCode`: `ask`, `ask_json` and
`watch` all work, streaming included, with nothing in this package
knowing what a prompt is.

A sandbox belongs to one `Sandbox` row, which is why `over` takes a
`SandboxRef` rather than a name: the name is derived from the row, a
second container for it becomes impossible to create by accident, and
cleanup can find the container without holding a handle to it. One row
may serve more than one operation — an implementation and the review
that follows it — and which is using it belongs on the lease, not
here.

Use it as a context manager. The container is removed on the way out
whatever happened, and a worker that dies instead leaves a labelled
stray for `sweep` to collect.

    ref = SandboxRef(id=str(record.pk))
    with AgentSandbox.over(clone_url, ref=ref) as box:
        answer = box.agent.ask(cwd=box.cwd, prompt='...')
"""

from __future__ import annotations

import json
import logging
import os
import time
import urllib.error
import urllib.request
from pathlib import Path
from typing import Callable, Collection

from services.developer.claude_code.client import ClaudeCode
from services.developer.claude_code.model_access import ModelAccess
from services.developer.claude_code.transport import SidecarTransport
from services.developer.github.file_change import FileChange, LocalFileChanges
from services.developer.container.branch_state import BRANCH_STATE, BranchState
from services.developer.container.dependencies import EXCLUDED, FIND, Dependencies
from services.developer.container.egress import EgressProxy
from services.developer.container.app_folder_scripts import (
    APPS_KIT, DROP_FILE, HAS_DEV_KEY, MERGE_SAVE, PUT_FILE, READ_MARK, REMOVE_APP, SAVE_APP, SAVED_AS, START_DEV,
    STOP_DEV, UNPACK_APP,
)
from services.developer.container.engine import ContainerEngine
from services.developer.container.errors import ContainerError, RepoAccessRefused
from services.developer.container.file_save import FAILED, FileSave
from services.developer.container.handle import ContainerHandle
from services.developer.container.ref import ID_LABEL, OWNER_LABEL, OWNER_VALUE, SandboxRef
from services.developer.container.spec import APPS_DIR, WORK_TREE, WORKSPACE, ContainerSpec
from services.developer.container.system import SYSTEM_ARGV, ContainerSystem
from services.developer.container.toolchains import JAVA_DEFAULT, Toolchains
from services.developer.container.tree_snapshot import MARK, TREE_SNAPSHOT, TreeSnapshot

__all__ = ['AgentSandbox']

logger = logging.getLogger(__name__)

#: Where the code graph, which runs no longer build, kept its database inside the tree. Sandboxes restored from an
#: older base or archive may still hold it, so it stays out of every commit and snapshot.
GRAPH_DIR = '.code-review-graph'

HEALTH_POLL_SECONDS = 0.5

#: How often to say that a slow start is still going. Long enough not
#: to be chatter, short enough that somebody watching a ticket does
#: not conclude the run has died.
STARTUP_NOTE_SECONDS = 10


#: For git commands that talk to the gate, in a tree the agent could
#: write to: its hooks never run, and no helper it configured is asked
#: for a credential.
HARDENED = ['-c', 'core.hooksPath=/dev/null', '-c', 'credential.helper=', '-c', 'protocol.ext.allow=never']

#: Where `origin` points while a box is put away. The gate's address carries
#: its grant's token; a kept volume, its archive, and every box started from
#: a project's base would otherwise hold one. Resuming sets the gate again.
CLOSED_REMOTE = 'https://git-gate.invalid/closed'

#: Every place git keeps the gate's address: `origin`, the last fetch's
#: `FETCH_HEAD`, and the reflogs, whose "clone: from" line names it.
CLOSE_REMOTE = (
    'cd "$0" && git remote set-url origin "$1" && rm -f "$(git rev-parse --git-dir)/FETCH_HEAD" '
    '&& git reflog expire --expire=now --all'
)

#: One file's change since a base: tracked, a diff against the base; not
#: yet tracked, a diff against nothing, so a new file reads as added.
CHANGE_SINCE = (
    'cd "$0" || exit 2; '
    'if git ls-files --error-unmatch -- "$2" >/dev/null 2>&1; '
    'then git diff --no-color "$1" -- "$2"; '
    'else git diff --no-color --no-index -- /dev/null "$2"; fi'
)


#: `CHANGE_SINCE`, after a line naming the file's blob sha: what the studio keeps of one changed file.
FILE_PATCH = f'cd "$0" || exit 2; echo "{MARK}sha $(git hash-object -- "$2" 2>/dev/null)"; ' + CHANGE_SINCE.removeprefix('cd "$0" || exit 2; ')


class AgentSandbox:
    def __init__(
        self,
        *,
        handle: ContainerHandle,
        engine: ContainerEngine,
        cwd: Path,
        ref: SandboxRef,
        image: str = '',
        model_access: 'ModelAccess | None' = None,
        sidecar_token: str = '',
    ) -> None:
        self._handle = handle
        self._engine = engine
        self._cwd = cwd
        self._ref = ref
        self._image = image
        self._agent = ClaudeCode(
            SidecarTransport(url=handle.endpoint, workspace=Path(WORKSPACE), token=sidecar_token),
            model_access=model_access,
        )

    # ── the three verbs ────────────────────────────────────────────

    @classmethod
    def over(
        cls,
        clone_url: str,
        *,
        ref: SandboxRef,
        engine: ContainerEngine | None = None,
        spec: ContainerSpec | None = None,
        on_progress: Callable[[str], None] | None = None,
        model_access: 'ModelAccess | None' = None,
        sidecar_token: str = '',
    ) -> 'AgentSandbox':
        """Spin one up over `tree` for `ref`, and wait for it to
        answer.

        One container per row. The name is derived from the row rather
        than chosen, so a second attempt cannot quietly end up with
        two containers — and any container left by
        a previous attempt is cleared first, for the same reason
        `add_branch_worktree` forces: something a crashed run left
        behind must not refuse the next one forever.

        `clone_url` is where the tree comes from: the git gate, with a
        grant that can read this one repository. Cloned onto the box's
        own volume, mounted into no other container, so what the agent
        works on is shared with nothing. Nothing of the host's is mounted
        in. A volume kept from before, a suspended box resuming, already
        holds the tree: it is brought up to date instead of cloned.

        `model_access` is how the agent reaches the model: through the
        model gate, a grant per run, every token metered there. The
        container is given no credential, so without it the agent cannot
        answer.

        `sidecar_token` is what the agent inside answers to: every sandbox
        shares a network, and a sidecar that answered anyone would let one
        sandbox drive another.

        `on_progress` is handed a plain sentence whenever there is
        something to say about starting up. It exists because this is
        the one stretch of a run with nothing to show: the shared
        sidecar was always up, so work began the moment it was asked
        for, and a private container takes seconds to boot before the
        agent says anything at all. Somebody watching a ticket through
        that silence has no way to tell it from a run that died.

        A callback rather than an event, because the shape an event
        takes belongs to whoever is displaying it. Nothing in this
        package knows what a ticket thread is.

        Raises `ContainerError` if it cannot be started or never comes
        up, having removed whatever it did create — a half-started
        sandbox is not something to hand back.
        """
        say = on_progress or (lambda _line: None)
        engine = engine or ContainerEngine.default()
        spec = (
            (spec or cls.default_spec())
            .labelled(**dict(ref.labels))
            .named(ref.container_name)
            .on_disk(ref.disk_name)
            .answering_to(sidecar_token)
        )

        cls.discard_for(ref, engine=engine)
        say('Starting a sandbox')
        handle = engine.create(spec)
        box = cls(
            handle=handle, engine=engine, cwd=Path(WORK_TREE), ref=ref,
            image=spec.image, model_access=model_access, sidecar_token=sidecar_token,
        )
        try:
            box.wait_until_ready(spec.ready_timeout, on_progress=say)
            if box.has_tree():
                say('Bringing the code up to date')
                box.use_remote(clone_url)
                box.fetch_all()
            else:
                box.clone_tree(clone_url, on_progress=say)
        except Exception:
            # Every failure, not just the expected one. A container is
            # already running by this point, and anything that gets
            # past here without removing it leaks something nothing
            # will ever ask about — which is exactly what a stray
            # `AttributeError` in the health check did.
            logger.warning(
                'sandbox: %s never came up — %s',
                ref.container_name, engine.logs(handle),
            )
            engine.remove(handle)
            raise
        return box

    @classmethod
    def attach(
        cls,
        *,
        ref: SandboxRef,
        endpoint: str,
        container_id: str,
        engine: ContainerEngine | None = None,
        model_access: 'ModelAccess | None' = None,
        sidecar_token: str = '',
    ) -> 'AgentSandbox':
        """Bind to a container that is already running.

        The other half of the row surviving a task boundary. A review
        is dispatched as its own Celery task and may not share a
        worker with the run that started the container, so it rebuilds
        a client from what the row recorded rather than starting
        anything.

        No health check: the reconciler is what decides whether a row
        still has a container behind it, and re-asking here would make
        every reuse pay for a round trip to answer a question the
        table already answers.
        """
        return cls(
            handle=ContainerHandle(
                id=container_id, name=ref.container_name,
                endpoint=endpoint, labels=ref.labels,
            ),
            engine=engine or ContainerEngine.default(),
            cwd=Path(WORK_TREE),
            ref=ref,
            model_access=model_access,
            sidecar_token=sidecar_token,
        )

    @property
    def agent(self) -> ClaudeCode:
        """The agent inside, as an ordinary client. Every query this
        package supports is one of its methods."""
        return self._agent

    @property
    def ref(self) -> SandboxRef:
        """The row this container belongs to."""
        return self._ref

    @property
    def image(self) -> str:
        """What it was started from. Recorded on the row so an
        operator can tell which build a session actually ran."""
        return self._image

    @property
    def handle(self) -> ContainerHandle:
        """What the runtime gave back. The row persists its id and
        endpoint, so a later task can reach the same container without
        having created it."""
        return self._handle

    @property
    def cwd(self) -> Path:
        """The tree, which the container and this process name
        identically: the volume is mounted at the same point on both
        sides, so there is no host path to translate into a container
        path. This is what goes to `agent.ask(cwd=...)`."""
        return self._cwd

    def discard(self) -> None:
        """Gone, its volume with it. Safe to call twice, and never raises."""
        self._engine.remove(self._handle)
        self._engine.remove_disk(self._ref.id)

    def suspend(self) -> None:
        """The container gone and its volume kept, so `over` can start
        another on the same work. Its CPU and memory are freed, and
        whatever it held outside the volume, download caches included,
        goes with it, and the volume keeps no credential. Never raises."""
        try:
            self._engine.run_in(self._handle, ['sh', '-c', CLOSE_REMOTE, WORK_TREE, CLOSED_REMOTE])
        except Exception:
            logger.warning('sandbox: could not close the remote of %s', self._handle.name, exc_info=True)
        self._engine.remove(self._handle)

    def provide_toolchains(self, on_progress: Callable[[str], None] | None = None) -> list[str]:
        """Have the toolchains the tree pins, or Java's default where a
        Java project pins none, on this box's PATH: those missing installed into the server's shared
        ones, then a command made for each. Answers what was installed.

        What the shared toolchains do not take, the box installs for itself
        the first time something runs it. Raises `ContainerError` when the
        install failed.
        """
        self._engine.run_in(self._handle, ['sh', '-c', JAVA_DEFAULT, WORK_TREE])
        code, output = self._engine.run_in(
            self._handle, ['sh', '-c', 'cd "$0" && mise ls --current --missing --json', WORK_TREE],
        )
        missing = Toolchains.specs(output) if code == 0 else []
        installed = []
        if missing:
            (on_progress or (lambda _line: None))('Installing the tools the project uses')
            installed = self._engine.install_toolchains(missing)
        self._engine.run_in(self._handle, ['mise', 'reshim'])
        return installed

    def default_branch(self) -> str:
        """The branch a fresh clone stands on: the repository's default."""
        return self._git(['symbolic-ref', '--short', 'HEAD']).strip()

    def start_on(self, branch: str) -> None:
        """Stand on `origin/<branch>` as it is now, as a fresh clone would:
        a box started from a project's base holds the default branch as it
        was when the base was built."""
        self._git(['checkout', '--force', '-B', branch, f'origin/{branch}'])

    def install_dependencies(self, on_progress: Callable[[str], None] | None = None) -> int:
        """Install the tree's dependencies from its lockfiles, folder by
        folder. Answers how many installed; one that fails is logged and the
        rest go on, since a base with some installed still saves that much."""
        self._engine.run_in(self._handle, [
            'sh', '-c', 'printf "%s\\n" "$@" >> "$0/.git/info/exclude"', WORK_TREE, *EXCLUDED,
        ])
        _, listing = self._engine.run_in(self._handle, ['sh', '-c', FIND, WORK_TREE])
        say = on_progress or (lambda _line: None)
        installed = 0
        for folder, command in Dependencies.steps(listing):
            say(f'Installing dependencies in {folder}')
            code, output = self._engine.run_in(self._handle, ['sh', '-c', f'cd "$0" && {command}', f'{WORK_TREE}/{folder}'])
            if code == 0:
                installed += 1
            else:
                logger.warning('sandbox: %s failed in %s — %s', command, folder, output[-300:])
        return installed

    def has_tree(self) -> bool:
        """Whether the volume already holds a clone: a resumed box's."""
        code, _ = self._engine.run_in(self._handle, ['test', '-d', f'{WORK_TREE}/.git'])
        return code == 0

    # ── lifetime ───────────────────────────────────────────────────

    def __enter__(self) -> 'AgentSandbox':
        return self

    def __exit__(self, *_: object) -> None:
        self.discard()

    def clone_tree(
        self,
        url: str,
        *,
        on_progress: Callable[[str], None] | None = None,
    ) -> None:
        """Clone the repository into the container's own filesystem.

        The step that makes a sandbox isolated rather than merely
        private: the tree is the container's own, shared with no other
        run and gone with the container. Cloned rather than copied so
        the agent has real history to read: a review wants `git log`
        and a merge base, and a directory of files is not a repository.

        From `url`, the git gate, so every branch arrives as
        `origin/<branch>` and nothing of the host's is mounted in.
        """
        say = on_progress or (lambda _line: None)
        say('Copying the code in')
        code, output = self._engine.run_in(
            self._handle,
            ['git', *HARDENED, 'clone', '--no-tags', '--quiet', url, WORK_TREE],
        )
        if code != 0:
            raise RepoAccessRefused.or_error(
                output, f'could not copy the code into {self._handle.name}: {output[:300]}',
            )

    def fetch_all(self) -> None:
        """Bring every `origin/<branch>` up to date, for a container kept
        from an earlier operation whose branches may have moved since."""
        self._git([*HARDENED, 'fetch', '--no-tags', '--quiet', '--prune', 'origin',
                   '+refs/heads/*:refs/remotes/origin/*'])

    def checkout(self, ref: str) -> None:
        """Put the working tree on `ref`.

        Detached, because a review only reads. A run that writes is put on
        a branch of its own afterwards, by `work_on`.

        Forced, because a tree a previous operation left dirty must
        not refuse the next one — this container serves a whole
        ticket, so there usually was a previous one.
        """
        self._git(['checkout', '--force', '--detach', ref])

    def commit_work(self, message: str, *, author: str, email: str) -> str:
        """Commit whatever the agent left uncommitted, inside the container,
        so it can be pushed and a reviewer sharing the container sees a
        history that says what the tree holds.

        The repository's own hooks are not run. Once the agent has
        installed the project's packages, a lint or commitlint hook may be
        set, and it is the agent's job to satisfy those while it works, not
        a reason to throw its work away at the end.

        Answers with the sha, or `''` when there was nothing to commit: a
        run that found the ticket already satisfied has done its job.
        Raises `ContainerError` when git refuses, rather than answering as
        if nothing had changed.
        """
        self._git(['add', '--all'])
        # Then the code graph's database back out, whatever ignored it or
        # failed to. Not a pathspec on the add: git refuses an add that
        # names an ignored path, even to leave it out.
        self._git(['rm', '-r', '-q', '--cached', '--ignore-unmatch', '--', GRAPH_DIR])
        if self._nothing_to_commit():
            return ''
        code, output = self._engine.run_in(
            self._handle,
            self._git_argv([
                *HARDENED, '-c', f'user.name={author}', '-c', f'user.email={email}',
                'commit', '--no-verify', '-m', message,
            ]),
        )
        if code != 0:
            raise ContainerError(f'git commit failed in {self._handle.name}: {output[:300]}')
        return self.head_sha()

    def _nothing_to_commit(self) -> bool:
        """Nothing staged, and no merge waiting to be concluded: a merge
        whose conflicts were resolved to what was already there stages
        nothing and still has to be committed."""
        code, _ = self._engine.run_in(self._handle, [
            'sh', '-c', 'git -C "$0" diff --cached --quiet && ! git -C "$0" rev-parse -q --verify MERGE_HEAD >/dev/null',
            WORK_TREE,
        ])
        return code == 0

    def merge_in(self, branch: str, *, author: str, email: str) -> list[str] | None:
        """Merge `origin/<branch>` into the tree, as the teammate. The files
        left in conflict, for the agent to resolve; `[]` when it merged
        cleanly and is committed; None when `branch` could not be fetched.

        A merge left in conflict is concluded by `commit_work`: git commits
        a merge in progress once its files are added. One git refused
        outright, leaving nothing in conflict, is undone and raises
        `ContainerError`, rather than reading as a clean merge."""
        if not self.fetch_branch(branch):
            return None
        code, _ = self._engine.run_in(
            self._handle,
            self._git_argv([
                *HARDENED, '-c', f'user.name={author}', '-c', f'user.email={email}',
                'merge', '--no-edit', '--no-ff', f'origin/{branch}',
            ]),
        )
        if code == 0:
            return []
        _, output = self._engine.run_in(self._handle, self._git_argv(['diff', '--name-only', '--diff-filter=U']))
        conflicts = [line for line in output.splitlines() if line]
        if not conflicts:
            self._engine.run_in(self._handle, self._git_argv(['merge', '--abort']))
            raise ContainerError(f'git merge of origin/{branch} failed in {self._handle.name}')
        return conflicts

    def unresolved(self, paths: list[str]) -> list[str]:
        """Of `paths`, the files that still hold a conflict marker."""
        if not paths:
            return []
        _, output = self._engine.run_in(
            self._handle, self._git_argv(['grep', '-l', '-E', '^(<<<<<<<|>>>>>>>) ', '--', *paths]),
        )
        return [line for line in output.splitlines() if line]

    def continue_branch(self, branch: str) -> bool:
        """Stand on the ticket's pushed branch, unless this tree already
        holds it. True when it moved.

        A fresh container is cloned through the git gate onto the default
        branch; the ticket's branch itself only arrives as
        `origin/<branch>`. A second run in a new container would
        otherwise start from the default branch, as if the work on the
        ticket had never happened, and its patch would undo it. A
        container that already did the work holds the branch and more,
        and is left alone.
        """
        remote = f'origin/{branch}'
        code, _ = self._engine.run_in(
            self._handle, self._git_argv(['merge-base', '--is-ancestor', remote, 'HEAD']),
        )
        # 0: HEAD already holds it. 1: it does not. Anything else: no such branch yet.
        if code != 1:
            return False
        self._keep_unpushed(branch, remote)
        self.checkout(remote)
        return True

    def _keep_unpushed(self, branch: str, remote: str) -> None:
        """Commits here that the pushed branch does not have (a push that was
        refused, a branch somebody else moved) are kept under `kept/<branch>`
        before the tree moves to the pushed branch, rather than dropped."""
        code, _ = self._engine.run_in(self._handle, self._git_argv(['merge-base', '--is-ancestor', 'HEAD', remote]))
        if code == 1:
            self._git(['branch', '-f', f'kept/{branch}', 'HEAD'])
            logger.warning('sandbox: kept commits %s had not pushed as kept/%s', self._handle.name, branch)

    def sign_as(self, author: str, email: str) -> None:
        """Whose name the agent's own commits carry. Set in the tree's
        config, because the agent commits with plain `git commit`. One
        exec for both: each is a round trip through the launcher."""
        code, output = self._engine.run_in(self._handle, [
            'sh', '-c', 'git -C "$0" config user.name "$1" && git -C "$0" config user.email "$2"',
            WORK_TREE, author, email,
        ])
        if code != 0:
            raise ContainerError(f'git config failed in {self._handle.name}: {output[:300]}')

    def abandon_unfinished_merge(self) -> bool:
        """Undo a merge an earlier run in this container left in conflict.
        Left in place, the next commit would conclude it, markers and all.
        True when there was one."""
        code, _ = self._engine.run_in(self._handle, [
            'sh', '-c', 'git -C "$0" rev-parse -q --verify MERGE_HEAD >/dev/null && git -C "$0" merge --abort',
            WORK_TREE,
        ])
        return code == 0

    def work_on(self, branch: str) -> None:
        """Put the tree on a local branch named `branch`, where it stands.
        A continued ticket is checked out detached and a fresh one sits on
        the default branch; either way the agent's own `git push origin
        HEAD` needs a branch of that name to push."""
        self._git(['checkout', '-B', branch])

    def use_remote(self, url: str) -> None:
        """Point `origin` at `url`: the git gate, for a run that fetches
        and pushes through it, with a grant for this run's branch."""
        self._git(['remote', 'set-url', 'origin', url])

    def fetch_branch(self, branch: str) -> bool:
        """Bring `origin/<branch>` up to date with GitHub. False when
        GitHub has no such branch yet, or could not be reached."""
        code, _ = self._engine.run_in(
            self._handle,
            self._git_argv([
                *HARDENED, 'fetch', '--no-tags', '--quiet', 'origin',
                f'+refs/heads/{branch}:refs/remotes/origin/{branch}',
            ]),
        )
        return code == 0

    def branch_on_github(self, branch: str) -> bool | None:
        """Whether GitHub has `branch` now: False only when GitHub answered that it has none, None when it could
        not be asked."""
        code, _ = self._engine.run_in(
            self._handle,
            self._git_argv([*HARDENED, 'ls-remote', '--exit-code', '--heads', 'origin', f'refs/heads/{branch}']),
        )
        return True if code == 0 else False if code == 2 else None

    def knows_branch(self, branch: str) -> bool:
        """Whether this tree still holds `origin/<branch>` as git last saw it, which a branch deleted on GitHub
        leaves behind until it is pruned."""
        code, _ = self._engine.run_in(
            self._handle, self._git_argv(['rev-parse', '-q', '--verify', f'refs/remotes/origin/{branch}']),
        )
        return code == 0

    def push(self, branch: str, *, remote: str = 'origin') -> None:
        """Push HEAD to `branch` through `remote`, `origin` or a gate URL
        given for this push alone. The gate refuses any other ref, whatever
        the tree's config says; hooks are off so nothing the agent wrote
        runs here."""
        self._git([*HARDENED, 'push', '--no-verify', '--quiet', remote, f'HEAD:refs/heads/{branch}'])

    def has_pushed(self, branch: str) -> bool:
        """Whether `branch` on GitHub is already where the tree is, as git last saw it: every fetch and push moves
        `origin/<branch>`, so this asks nobody. False when it cannot tell."""
        code, _ = self._engine.run_in(self._handle, [
            'sh', '-c', 'test "$(git -C "$0" rev-parse -q --verify "refs/remotes/origin/$1")" = "$(git -C "$0" rev-parse HEAD)"',
            WORK_TREE, branch,
        ])
        return code == 0

    def branch_state(self, url: str, branch: str, *, fetch: bool = True) -> BranchState | None:
        """Where the tree stands against `branch` on GitHub, fetched from
        `url` without touching `origin`, which the agent's session may be
        using; without `fetch`, against the branch as last fetched. One
        exec. None when the tree could not be read."""
        code, output = self._engine.run_in(
            self._handle, ['sh', '-c', BRANCH_STATE, WORK_TREE, url if fetch else '', branch, GRAPH_DIR, *HARDENED],
        )
        return BranchState.from_output(output, branch) if code == 0 else None

    def tree_snapshot(self, *, largest: int) -> TreeSnapshot | None:
        """The tree as the studio shows it, read without a fetch: its files,
        its change since it left the default branch, uncommitted work and new
        files included, with the bytes of each file changed, up to `largest`.
        One exec. None when the tree could not be read."""
        code, output = self._engine.run_in(
            self._handle, ['sh', '-c', TREE_SNAPSHOT, WORK_TREE, GRAPH_DIR, str(largest)],
        )
        return TreeSnapshot.from_output(output) if code == 0 else None

    def fast_forward(self, branch: str) -> bool:
        """Move the tree up to `origin/<branch>` as last fetched, only when
        that adds commits on top of it. False when git would have to merge,
        or a file not committed is in the way."""
        code, _ = self._engine.run_in(self._handle, self._git_argv(['merge', '--ff-only', '--quiet', f'origin/{branch}']))
        return code == 0

    def change_since(self, base: str, path: str) -> FileChange | None:
        """What the tree has done to `path` since `base`, as it stands
        now, committed or not: the file as the step that wrote it left it.

        Read without touching the agent's index, which it is using: a file
        git does not track yet is diffed against nothing instead, where
        marking it intended-to-add would change what the agent's own
        `git status` and `git stash` see. One exec either way."""
        if not LocalFileChanges.is_safe(path):
            return None
        code, output = self._engine.run_in(self._handle, [
            'sh', '-c', CHANGE_SINCE, WORK_TREE, base, path,
        ])
        # `diff --no-index` answers 1 when the two differ, which they do.
        return FileChange.from_diff(path, output) if code in (0, 1) else None

    def file_patch(self, base: str, path: str) -> tuple[str, str] | None:
        """`path`'s blob sha and its change since `base` as `git diff` prints it, '' for none: what the studio keeps
        of one file after a person saved it, without reading the whole tree again. One exec; None when it failed."""
        code, output = self._engine.run_in(self._handle, ['sh', '-c', FILE_PATCH, WORK_TREE, base, path])
        first, _, patch = output.partition('\n')
        if code not in (0, 1) or not first.startswith(f'{MARK}sha '):
            return None
        return first[len(f'{MARK}sha '):].strip(), patch

    def save_file(self, path: str, data: bytes, *, opened_sha: str, root: str = WORK_TREE) -> FileSave:
        """Write `data` over `path` in `root`, the repository's tree or an app's folder, while it is still the file
        whose sha256 is `opened_sha`; otherwise say what it is now. One exec, whose script refuses a link or a path out
        of the folder. Nothing is staged or committed: the work goes out with the next push, as the agent's does."""
        code, output = self._engine.run_in(self._handle, FileSave.argv(root, path, data, opened_sha))
        return FileSave.from_output(output) if code == 0 else FileSave(FAILED)

    @staticmethod
    def tree_path(path: str) -> str:
        """`path` from the tree's root, or '' for a path outside the tree."""
        prefix = f'{WORK_TREE}/'
        return path[len(prefix):] if path.startswith(prefix) else ''

    def commits_since(self, base: str) -> list[str]:
        """The subjects of the commits on HEAD that `base` does not have, newest first."""
        code, output = self._engine.run_in(self._handle, self._git_argv(['log', '--format=%s', f'{base}..HEAD']))
        return output.splitlines() if code == 0 else []

    def files_since(self, base: str) -> list[str]:
        """The files HEAD has changed since it left `base`."""
        code, output = self._engine.run_in(self._handle, self._git_argv(['diff', '--name-only', f'{base}...HEAD']))
        return output.splitlines() if code == 0 else []

    def patch_since(self, base: str) -> str:
        """Everything HEAD has changed since it left `base`, as one text patch;
        `''` when git will not say."""
        code, output = self._engine.run_in(
            self._handle, self._git_argv(['diff', '--no-color', '--find-renames', f'{base}...HEAD']),
        )
        return output if code == 0 else ''

    @staticmethod
    def app_folder(key: str) -> Path:
        """The folder of the Studio app with this key, beside the tree."""
        return Path(APPS_DIR) / key

    def app_mark(self, folder: Path) -> tuple[str, str, bool]:
        """The save the app's folder holds, the commit that save's files are, and whether a merge into it waits to be
        settled; ('', '', False) when there is no folder."""
        code, output = self._engine.run_in(self._handle, ['sh', '-c', READ_MARK, str(folder)])
        said = output.split() if code == 0 else []
        if len(said) < 2:
            return '', '', False
        return said[0], said[1], said[2:] == ['clash']

    def app_manifest_id(self, folder: Path) -> str | None:
        """The id the app's folder's manifest.json gives it; None when it has none, or none Studio can read."""
        code, output = self._engine.run_in(self._handle, ['cat', str(folder / 'manifest.json')])
        if code != 0:
            return None
        try:
            said = json.loads(output)
        except ValueError:
            return None
        return said.get('id') if isinstance(said, dict) and isinstance(said.get('id'), str) else None

    def unpack_app(self, folder: Path, url: str, *, save: str) -> None:
        """The app's folder made anew from the zip at `url`, or empty with none; marked as from `save`."""
        code, output = self._engine.run_in(self._handle, ['sh', '-c', UNPACK_APP, str(folder), url, APPS_KIT, save])
        if code != 0:
            raise ContainerError(f'could not unpack the app into {self._handle.name}: {output[-300:]}')

    def save_app(
        self, folder: Path, zip_path: str, *, author: str, email: str, since: str
    ) -> tuple[str, int | None] | None:
        """What changed in the app's folder committed, and, when that is past the commit `since`, packed into a zip at
        `zip_path`, inside the box: the commit, and the zip's size in bytes or None when nothing changed. None, with
        nothing committed, while a merge's conflict markers remain."""
        code, output = self._engine.run_in(
            self._handle, ['sh', '-c', SAVE_APP, str(folder), author, email, zip_path, since]
        )
        if code == 0 and output.strip() == 'unsettled':
            return None
        said = dict(line.split(' ', 1) for line in output.splitlines() if line.startswith(('head ', 'size ')))
        if code != 0 or 'head' not in said:
            raise ContainerError(f'could not pack the app in {self._handle.name}: {output[-300:]}')
        return said['head'].strip(), int(said['size']) if 'size' in said else None

    def merge_save(self, folder: Path, url: str, *, save: str, since: str, author: str, email: str) -> bool:
        """The newer save at `url` merged into what changed in the app's folder since the commit `since`: True when it
        merged cleanly, False when the clashes are left in the files. The folder is marked as holding `save`."""
        code, output = self._engine.run_in(
            self._handle, ['sh', '-c', MERGE_SAVE, str(folder), author, email, url, save, since]
        )
        said = output.strip().splitlines()[-1:] if code == 0 else []
        if said not in (['merged'], ['conflict']):
            raise ContainerError(f'could not merge the app in {self._handle.name}: {output[-300:]}')
        return said == ['merged']

    def remove_app(self, folder: Path) -> None:
        """The app's folder gone from the box."""
        code, output = self._engine.run_in(self._handle, ['sh', '-c', REMOVE_APP, str(folder)])
        if code != 0:
            raise ContainerError(f'could not remove the app from {self._handle.name}: {output[-300:]}')

    def saved_app_as(self, folder: Path, save: str) -> None:
        """The app's folder marked as now being `save`."""
        code, output = self._engine.run_in(self._handle, ['sh', '-c', SAVED_AS, str(folder), save])
        if code != 0:
            raise ContainerError(f'could not mark the app saved in {self._handle.name}: {output[-300:]}')

    def put_file(self, path: str, url: str, *, content_type: str) -> None:
        """The file at `path`, inside the box, sent straight to a signed link."""
        code, output = self._engine.run_in(self._handle, ['sh', '-c', PUT_FILE, path, url, content_type])
        if code != 0:
            raise ContainerError(f'could not send {path} from {self._handle.name}: {output[-300:]}')

    def has_dev_key(self) -> bool:
        """Whether `dev` has a sign-in kept in the box."""
        code, _ = self._engine.run_in(self._handle, ['sh', '-c', HAS_DEV_KEY])
        return code == 0

    def start_dev(
        self, folders: list[Path], *, studio_url: str, workspace_id: str, workspace_name: str, key: str = ''
    ) -> None:
        """`blacksmith-apps dev` running on its own for each app's folder, unless it runs there already; `key`, when
        given, kept first as the sign-in every app's `dev` in the box reads."""
        code, output = self._engine.run_in(
            self._handle,
            ['sh', '-c', START_DEV, studio_url, workspace_id, workspace_name, key, *map(str, folders)],
        )
        if code != 0:
            raise ContainerError(f'could not start dev in {self._handle.name}: {output[-300:]}')

    def stop_dev(self, folder: Path) -> None:
        """The app's `dev` stopped, if it runs."""
        code, output = self._engine.run_in(self._handle, ['sh', '-c', STOP_DEV, folder.name])
        if code != 0:
            raise ContainerError(f'could not stop dev for {folder.name} in {self._handle.name}: {output[-300:]}')

    def drop_file(self, path: str) -> None:
        """The file at `path`, inside the box, gone; never raises, as a leftover file costs nothing but room."""
        try:
            self._engine.run_in(self._handle, ['sh', '-c', DROP_FILE, path])
        except Exception:
            logger.warning('sandbox: could not drop %s in %s', path, self._handle.name, exc_info=True)

    def head_sha(self) -> str:
        """What the tree is at. Read after cloning, it is the base
        this run started from — a sha rather than a branch name, so it
        still means the same thing if the branch moves."""
        return self._git(['rev-parse', 'HEAD']).strip()

    def system(self) -> ContainerSystem:
        """The operating system it runs, read once it is up. Empty when it
        could not be read: nothing depends on it but what a person sees."""
        try:
            code, output = self._engine.run_in(self._handle, SYSTEM_ARGV, timeout=30)
        except ContainerError:
            return ContainerSystem()
        return ContainerSystem.from_output(output) if code == 0 else ContainerSystem()

    def diff_from(self, base: str) -> str:
        """What this run changed, as a patch against `base`.

        `--binary` because a diff without it describes a binary change
        without carrying it, and applies as an error rather than as
        the change.

        Returned with its trailing newline intact, and given one if it
        somehow lost it. `git apply` reports a patch whose last line
        is unterminated as "corrupt patch at line N", which sends
        whoever reads it looking at line N rather than at the end.
        """
        patch = self._git(['diff', '--binary', f'{base}..HEAD'])
        if patch and not patch.endswith('\n'):
            patch += '\n'
        return patch

    def _git(self, args: list[str]) -> str:
        code, output = self._engine.run_in(
            self._handle, self._git_argv(args),
        )
        if code != 0:
            raise RepoAccessRefused.or_error(
                output, f'git {args[0]} failed in {self._handle.name}: {output[:300]}',
            )
        return output

    @staticmethod
    def _git_argv(args: list[str]) -> list[str]:
        """Always at the working tree, never wherever the container
        happens to have started."""
        return ['git', '-C', WORK_TREE, *args]

    def wait_until_ready(
        self,
        timeout: int,
        *,
        on_progress: Callable[[str], None] | None = None,
    ) -> None:
        """Block until the sidecar inside answers `/health`.

        Polled rather than assumed: `create` returns when the
        container is running, which is before the server inside it is
        listening, and a query sent into that gap fails as a
        connection error that reads like the sidecar being down.

        Says so every `STARTUP_NOTE_SECONDS` rather than on every
        poll. Half a second is the right interval for asking and the
        wrong one for telling somebody.
        """
        say = on_progress or (lambda _line: None)
        started = time.monotonic()
        deadline = started + timeout
        spoken = 0.0
        while time.monotonic() < deadline:
            if self.is_ready():
                say('Sandbox ready')
                return
            waited = time.monotonic() - started
            if waited - spoken >= STARTUP_NOTE_SECONDS:
                spoken = waited
                say(f'Still starting the sandbox ({int(waited)}s)')
            time.sleep(HEALTH_POLL_SECONDS)
        raise ContainerError(
            f'{self._handle.name} did not answer within {timeout}s',
        )

    def is_ready(self) -> bool:
        try:
            with urllib.request.urlopen(
                f'{self._handle.endpoint}/health', timeout=2,
            ) as response:
                return response.status == 200
        except (urllib.error.URLError, OSError, ValueError):
            return False

    # ── pure ───────────────────────────────────────────────────────

    @classmethod
    def default_spec(cls) -> ContainerSpec:
        """What to launch, read off the environment the worker is
        already running in.

        Carries the network settings and the resource ceiling, and
        deliberately no image. Which image to run is the caller's
        decision and nothing this package can guess — it is a role in
        the caller's vocabulary resolving to a tag in the caller's
        registry. Leaving it blank here is what keeps that name in one
        place instead of two that can drift apart.

        Where the container is reachable is the engine's business, and
        is likewise not named here.
        """
        return ContainerSpec(name='sandbox', env=cls._sandbox_env())

    @classmethod
    def discard_for(
        cls, ref: SandboxRef, *, engine: ContainerEngine | None = None,
    ) -> int:
        """Remove this row's container, whoever created it.

        By label rather than by a handle, because the process that
        created it may be gone: a worker that restarted mid-run has
        no handle left, and the container is still running. The row is
        the one thing both halves know.
        """
        engine = engine or ContainerEngine.default()
        try:
            found = engine.find(ID_LABEL, ref.id)
        except ContainerError as exc:
            # Clearing an earlier attempt is best-effort. Refusing to
            # start because we could not check would turn a runtime
            # hiccup into a failed run.
            logger.warning(
                'sandbox: could not check for an earlier %s — %s',
                ref.container_name, exc,
            )
            return 0
        for stray in found:
            engine.remove(stray)
        return len(found)

    @classmethod
    def is_outdated(cls, ref: SandboxRef, *, engine: ContainerEngine | None = None) -> bool:
        """Whether this row's container runs an older image than the current one. False when it cannot be told: a
        box is never thrown over for a check that did not answer."""
        engine = engine or ContainerEngine.default()
        try:
            return any(found.is_outdated for found in engine.find(ID_LABEL, ref.id))
        except ContainerError as exc:
            logger.warning('sandbox: could not check the image of %s — %s', ref.container_name, exc)
            return False

    @classmethod
    def sweep(
        cls,
        *,
        keep: Collection[str],
        engine: ContainerEngine | None = None,
    ) -> int:
        """Remove containers whose row is no longer running.

        `keep` is the set of row ids still live, and it is required
        rather than optional on purpose. A sweep that removed every
        sandbox it found would be indistinguishable from killing the
        run next door. The `Sandbox` table is what knows which rows
        are still going, which is why the reconciler that owns that
        table is the caller.
        """
        engine = engine or ContainerEngine.default()
        alive = {str(one) for one in keep}
        strays = [
            found for found in engine.find(OWNER_LABEL, OWNER_VALUE)
            if found.label(ID_LABEL) not in alive
        ]
        for stray in strays:
            engine.remove(stray)
        if strays:
            logger.info('sandbox: swept %s stray container(s)', len(strays))
        return len(strays)

    @staticmethod
    def _sandbox_env() -> tuple[tuple[str, str], ...]:
        """The way off the sandbox network, and the mark that turns on
        the code graph.

        No secret at all. The agent may run anything, so anything in
        here can be printed: it reaches the model through the model gate
        and GitHub through the git gate, and both hold the credentials.
        """
        # Tells the sidecar it holds one project's tree and nothing else:
        # its agent gets the code graph, and a writing run the whole shell.
        return (('SANDBOXED', '1'),) + tuple(EgressProxy.env(
            proxy=os.environ.get('SANDBOX_EGRESS_PROXY', ''),
            direct=os.environ.get('SANDBOX_NO_PROXY', ''),
        ).items())
