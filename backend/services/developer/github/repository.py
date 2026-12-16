"""`Repository` — a git checkout at a path.

Every subprocess call in this package goes through `_run`. Everything
else — building the argument list, building the environment, reading a
result — is a pure function of its inputs, which is what makes the
effectful surface small enough to reason about.

The checkout is of a user-supplied repository, so every invocation
carries the same hardening: hooks disabled, the `ext` protocol
refused, LFS smudge/clean filters neutered, and an environment
stripped to the few variables git legitimately needs. Hooks and LFS
filters are both arbitrary-code-execution vectors a repo can set on
itself.

Clones are whole — no `--depth`, no `--single-branch`. A shallow
single-branch checkout is right for reading a codebase as it stands
and wrong for reviewing a change, which needs the branch it came from,
the branch it targets, and enough history to tell them apart. On the
repositories this runs against the difference is around two seconds.
"""

from __future__ import annotations

import logging
import os
import re
import shutil
import subprocess
from pathlib import Path

from services.developer.github.remote_auth import RemoteAuth

__all__ = ['GitError', 'Repository']

logger = logging.getLogger(__name__)

DEFAULT_TIMEOUT_SECONDS = 600
#: `rev-parse` and friends answer immediately or not at all.
READ_TIMEOUT_SECONDS = 30

#: The `x-access-token:<token>@` half of the remote URL. Git echoes
#: the URL it was given when a fetch or a clone fails, so its stderr
#: carries a live credential — and that stderr is what a `GitError`
#: message is made of. Taken out at the one place stderr is read, so
#: nothing downstream has to remember.
_CREDENTIAL_IN_URL = re.compile(r'(?<=://)[^/\s@]+@')


class GitError(Exception):
    """A git invocation that could not complete — no credential, auth
    refused, network gone, repository missing."""


class Repository:
    #: Applied to every invocation. See the module docstring for why
    #: each one is here; none of them are optional.
    SAFE_CONFIG = (
        '-c', 'core.hooksPath=/dev/null',
        '-c', 'protocol.ext.allow=never',
        '-c', 'filter.lfs.smudge=',
        '-c', 'filter.lfs.clean=',
        '-c', 'filter.lfs.process=',
        '-c', 'filter.lfs.required=false',
    )

    #: The only variables git is handed. A cloned `.git/config` can
    #: otherwise point a later command at whatever the process env
    #: holds, so the allowlist is the defence.
    KEPT_ENV = ('PATH', 'LANG', 'LC_ALL', 'LC_CTYPE', 'HOME', 'TMPDIR')

    def __init__(
        self, path: Path, *, timeout: int = DEFAULT_TIMEOUT_SECONDS,
    ) -> None:
        self._path = path
        self._timeout = timeout

    @property
    def path(self) -> Path:
        return self._path

    @property
    def exists(self) -> bool:
        return (self._path / '.git').exists()

    def clone(self, url: str) -> None:
        """Fresh clone into `path`. Whole: all branches, all history.
        `origin` is stored without the credential; see `RemoteAuth`."""
        self._path.parent.mkdir(parents=True, exist_ok=True)
        remote = RemoteAuth.split(url)
        self._git(
            'clone', '--no-single-branch', '--no-tags',
            '--no-recurse-submodules', remote.url, str(self._path),
            at_path=False, failure='git clone failed', env=remote.env,
        )

    def refresh(self, url: str) -> None:
        """Bring an existing checkout up to date.

        The remote is rewritten first because an installation token
        lives about an hour, so the one embedded at clone time has
        almost certainly expired — and because the credential may have
        switched source since.

        `set-branches` is the migration for checkouts made when this
        cloned with `--single-branch`: those carry a refspec pinned to
        one branch, and no fetch widens it on its own. It is a no-op
        for anything cloned since."""
        remote = RemoteAuth.split(url)
        # Rewritten without the credential, which is also what takes
        # the token out of a checkout cloned before `RemoteAuth`.
        self._git('remote', 'set-url', 'origin', remote.url,
                  failure='git remote failed')
        self._git('remote', 'set-branches', 'origin', '*',
                  failure='git remote failed')
        self._git('fetch', '--no-tags', '--no-recurse-submodules',
                  'origin', failure='git fetch failed', env=remote.env)
        # `FETCH_HEAD`, not `origin/HEAD` — the latter is not set on
        # every checkout and errors with "unknown revision".
        self._git('reset', '--hard', 'FETCH_HEAD',
                  failure='git reset failed')

    def forget_credential(self) -> bool:
        """Take a credential out of `origin`, if one is written there.
        True when there was one. For checkouts cloned before
        `RemoteAuth`; `refresh` does the same as it passes."""
        result = self._run(
            self._argv('config', '--get', 'remote.origin.url'),
            check=False, timeout=READ_TIMEOUT_SECONDS,
        )
        stored = result.stdout.decode('utf-8').strip() if result.returncode == 0 else ''
        clean = RemoteAuth.split(stored).url
        if not stored or clean == stored:
            return False
        self._git('remote', 'set-url', 'origin', clean, failure='git remote failed')
        return True

    def add_worktree(self, path: Path, ref: str) -> None:
        """A second working tree, checked out at `ref`.

        The project's own checkout sits at whatever `refresh` last
        reset it to, which is the default branch. Reviewing a branch
        against that tree means `Read` answers with the file as it was
        before the change and `Grep` searches code the change has not
        touched — so the branch gets its own tree instead.

        Detached, because nothing here commits and a named branch
        would be one more thing to clean up. Forced, because a tree
        left behind by a crashed run would otherwise block the next
        one forever.
        """
        self.remove_worktree(path)
        self._git('worktree', 'add', '--detach', '--force',
                  str(path), ref, failure='git worktree add failed')

    def add_branch_worktree(self, path: Path, branch: str, base: str) -> None:
        """A second working tree on a branch of its own, cut from
        `base`.

        The named counterpart to `add_worktree`. A review reads and so
        wants a detached tree; writing needs somewhere to commit, and
        a detached HEAD has nothing to push. `-B` rather than `-b` so
        a branch left behind by a crashed run is reused rather than
        refusing the next one forever, which is the same reason the
        detached version forces.
        """
        self.remove_worktree(path)
        self._git('worktree', 'add', '-B', branch, str(path), base,
                  failure='git worktree add failed')

    def start_branch(self, branch: str, base: str) -> None:
        """Put this tree on `branch`, cut from `base`.

        `-B` rather than `-b` so a branch left by an earlier attempt
        is reset rather than refusing this one, which is the same
        reason `add_branch_worktree` forces.
        """
        self._git('checkout', '-B', branch, base,
                  failure='git checkout failed')

    def fetch_branch(self, url: str, branch: str) -> bool:
        """Fetch `branch` from the remote at `url` into `FETCH_HEAD`.
        False when the remote has no such branch yet."""
        remote = RemoteAuth.split(url)
        return self._run(
            self._argv('fetch', '--quiet', remote.url, f'refs/heads/{branch}'),
            check=False, env=remote.env,
        ).returncode == 0

    def continue_branch(self, branch: str) -> None:
        """Put this tree on `branch` at what `fetch_branch` just fetched,
        so a push from here continues the branch rather than replacing it."""
        self._git('checkout', '-B', branch, 'FETCH_HEAD',
                  failure='git checkout failed')

    def pending_diff(self) -> str:
        """Everything written here since the last commit, as a patch.

        `--intent-to-add` first, because a plain `git diff` does not
        see a file that git has never heard of — and a teammate's
        change is mostly new files. Marking them makes them diff
        against `/dev/null`, which is what `apply_patch` expects on
        the other side.

        `--binary` because a diff without it describes a binary change
        without carrying it, and applies as an error rather than as
        the change. An image or a font in the ticket is unusual, not
        impossible, and silently dropping it is the worst ending.

        Reads rather than writes, from the caller's point of view: it
        touches the index of a tree that exists to be thrown away.
        """
        self._git('add', '--all', '--intent-to-add',
                  failure='git add failed')
        return self._run(
            self._argv('diff', '--binary'),
        ).stdout.decode('utf-8', errors='replace')

    def apply_patch(self, diff: str) -> None:
        """Apply a patch `pending_diff` produced, over stdin.

        Piped rather than written to a file: the patch is already in
        memory, and a temporary file in a tree that is about to be
        committed is one more thing to remember to remove.
        """
        self._git(
            'apply', '--whitespace=nowarn', '-',
            failure='git apply failed', stdin=diff.encode('utf-8'),
        )

    def stage_all(self) -> bool:
        """Stage everything, and say whether there was anything.

        The question is asked after staging rather than before because
        `.gitignore` decides the answer: a run that wrote only ignored
        files has changed the tree and changed the repository not at
        all, and the two are indistinguishable until git has been
        asked.
        """
        self._git('add', '-A', failure='git add failed')
        return self._run(
            self._argv('diff', '--cached', '--quiet'),
            check=False,
            timeout=READ_TIMEOUT_SECONDS,
        ).returncode != 0

    def commit(self, message: str, *, name: str, email: str) -> str:
        """Commit what is staged, and answer with the new sha.

        The identity is passed per call rather than configured on the
        checkout: one checkout is written by whichever teammate was
        put on the ticket, and a name left in `.git/config` would sign
        the next one's work with the last one's.
        """
        self._git(
            '-c', f'user.name={name}', '-c', f'user.email={email}',
            'commit', '-m', message,
            failure='git commit failed',
        )
        return self.head_sha()

    def push(self, url: str, branch: str) -> None:
        """Push HEAD to `branch` on the remote at `url`.

        By URL rather than by remote name, because a worktree shares
        its parent's config — rewriting `origin` here would point the
        project's own checkout at a credential that expires in an
        hour.
        """
        remote = RemoteAuth.split(url)
        self._git(
            'push', remote.url, f'HEAD:refs/heads/{branch}',
            failure='git push failed', env=remote.env,
        )

    def remove_worktree(self, path: Path) -> None:
        """Take a worktree away, whether or not git agrees it exists.

        Never raises. This runs in a `finally`, and a cleanup that can
        fail the run it was cleaning up after is worse than a
        directory left on disk — which the next `add_worktree` removes
        anyway.
        """
        self._run(
            self._argv('worktree', 'remove', '--force', str(path)),
            check=False, timeout=READ_TIMEOUT_SECONDS,
        )
        shutil.rmtree(path, ignore_errors=True)
        # The registration outlives the directory when the remove above
        # failed, and a stale one makes `add` refuse the same path.
        self._run(
            self._argv('worktree', 'prune'),
            check=False, timeout=READ_TIMEOUT_SECONDS,
        )

    def head_sha(self) -> str:
        return self._run(
            self._argv('rev-parse', 'HEAD'),
            timeout=READ_TIMEOUT_SECONDS,
        ).stdout.decode('utf-8').strip()

    def commits_since(self, base: str) -> list[str]:
        """The subjects of the commits on HEAD that `base` does not have, newest first."""
        result = self._run(
            self._argv('log', '--format=%s', f'{base}..HEAD'),
            check=False, timeout=READ_TIMEOUT_SECONDS,
        )
        return result.stdout.decode('utf-8', errors='replace').splitlines() if result.returncode == 0 else []

    def files_since(self, base: str) -> list[str]:
        """The files HEAD has changed since it left `base`."""
        result = self._run(
            self._argv('diff', '--name-only', f'{base}...HEAD'),
            check=False, timeout=READ_TIMEOUT_SECONDS,
        )
        return result.stdout.decode('utf-8', errors='replace').splitlines() if result.returncode == 0 else []

    def patch_since(self, base: str) -> str:
        """Everything HEAD has changed since it left `base`, as one patch; `''`
        when git will not say."""
        result = self._run(
            self._argv('diff', '--no-color', '--find-renames', f'{base}...HEAD'),
            check=False, timeout=READ_TIMEOUT_SECONDS,
        )
        return result.stdout.decode('utf-8', errors='replace') if result.returncode == 0 else ''

    def has_ref(self, ref: str) -> bool:
        """Whether `ref` names a commit here."""
        return self._run(
            self._argv('rev-parse', '--verify', '--quiet', f'{ref}^{{commit}}'),
            check=False, timeout=READ_TIMEOUT_SECONDS,
        ).returncode == 0

    def diff_since(self, base: str, ref: str, path: str) -> str:
        """What `ref` changed in `path` since it left `base`, as a patch;
        `''` for no change or a ref git will not read."""
        result = self._run(
            self._argv('diff', f'{base}...{ref}', '--', path),
            check=False, timeout=READ_TIMEOUT_SECONDS,
        )
        return result.stdout.decode('utf-8', errors='replace') if result.returncode == 0 else ''

    def working_diff(self, path: str) -> str:
        """What the working tree has done to `path` since `HEAD`, committed
        or not, as a patch. A file git has never been told about is diffed
        against nothing, without touching the index."""
        tracked = self._run(
            self._argv('ls-files', '--error-unmatch', '--', path),
            check=False, timeout=READ_TIMEOUT_SECONDS,
        ).returncode == 0
        argv = (
            self._argv('diff', 'HEAD', '--', path) if tracked
            else self._argv('diff', '--no-index', '--', '/dev/null', path)
        )
        # `--no-index` answers 1 when the two differ, which is the point.
        result = self._run(argv, check=False, timeout=READ_TIMEOUT_SECONDS)
        return result.stdout.decode('utf-8', errors='replace') if result.returncode in (0, 1) else ''

    def head_branch(self) -> str:
        """The branch this checkout is sitting on, or `''`.

        `--abbrev-ref` answers the literal string `HEAD` for a
        detached checkout rather than failing, which is not a branch
        name and must not be shown as one. A worktree pinned to a ref
        is exactly that case, so this is not hypothetical.
        """
        result = self._run(
            self._argv('rev-parse', '--abbrev-ref', 'HEAD'),
            check=False, timeout=READ_TIMEOUT_SECONDS,
        )
        if result.returncode != 0:
            return ''
        name = result.stdout.decode('utf-8').strip()
        return '' if name == 'HEAD' else name

    def is_empty(self) -> bool:
        """No commits reachable from any ref. Answers False on any git
        error, so an unreadable checkout is treated as corrupt rather
        than empty — the two want opposite handling."""
        result = self._run(
            self._argv('rev-list', '--all', '--count'),
            check=False, timeout=READ_TIMEOUT_SECONDS,
        )
        return result.returncode == 0 and result.stdout.strip() == b'0'

    def remove(self) -> bool:
        """True when a directory was actually removed."""
        if not self._path.exists():
            return False
        shutil.rmtree(self._path, ignore_errors=True)
        return True

    # ── pure ───────────────────────────────────────────────────────

    @classmethod
    def env(cls) -> dict[str, str]:
        """The environment git is handed — the allowlist, plus the two
        settings that stop it prompting or reading system config."""
        kept = {
            key: value for key, value in os.environ.items()
            if key in cls.KEPT_ENV
        }
        return {
            **kept,
            'GIT_TERMINAL_PROMPT': '0',
            'GIT_CONFIG_NOSYSTEM': '1',
        }

    def _argv(self, *args: str, at_path: bool = True) -> list[str]:
        """The full command line for one invocation."""
        located = ['-C', str(self._path)] if at_path else []
        return ['git', *self.SAFE_CONFIG, *located, *args]

    @staticmethod
    def _reason(exc: subprocess.CalledProcessError) -> str:
        text = (exc.stderr or b'').decode('utf-8', errors='replace').strip()
        return _CREDENTIAL_IN_URL.sub('', text)

    # ── the effect boundary ────────────────────────────────────────

    def _git(
        self, *args: str, at_path: bool = True, failure: str,
        stdin: bytes | None = None, env: dict[str, str] | None = None,
    ) -> subprocess.CompletedProcess:
        """Run one git command, translating any failure into
        `GitError` with the reason git gave."""
        try:
            return self._run(self._argv(*args, at_path=at_path), stdin=stdin, env=env)
        except subprocess.CalledProcessError as exc:
            raise GitError(f'{failure}: {self._reason(exc)[:200]}') from exc
        except subprocess.TimeoutExpired as exc:
            raise GitError(f'{failure}: timed out after '
                           f'{self._timeout}s') from exc

    def _run(
        self,
        argv: list[str],
        *,
        check: bool = True,
        timeout: int | None = None,
        stdin: bytes | None = None,
        env: dict[str, str] | None = None,
    ) -> subprocess.CompletedProcess:
        """The only place this package starts a process. `env` is added
        to the allowlist for this one command: a remote's credential."""
        return subprocess.run(
            argv,
            check=check,
            capture_output=True,
            timeout=timeout if timeout is not None else self._timeout,
            env={**self.env(), **(env or {})},
            input=stdin,
        )
