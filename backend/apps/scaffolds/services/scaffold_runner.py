"""`ScaffoldRunner` — write the first commit and push it.

Called by the sandbox build, which is the setup step that gives a
project a checkout. An ordinary project's clones code that already
exists; a road map's writes it first. That is the whole of the
"different direction" a guided build takes through setup, and it
happens inside the step the apprentice is already watching rather than
in a job with no surface.

Two halves in two containers, for one reason each. The CLI runs in the
sandbox sidecar, because that is where Node is. The git work runs
here, because this is where the credential is — a sidecar that could
push to somebody's repository would be a sidecar holding their token.

Neither half involves a model. A road map knows what it wants built,
so asking an agent to run a command it was handed would spend tokens
to reach the same tree less reliably.

The order is: clone the repository we made them (one commit, a
README), write the scaffold beside it, copy it in, commit, push. Not a
force-push onto an empty repository: their history starts here and
should read like something a person did.

It takes minutes, so the apprentice watches it happen. The CLI's own
output is forwarded line by line as it prints — `JobLog` — and the git
half writes its own lines into the same console, so what a reader sees
is one stream rather than two with a gap in the middle. A cold npm
cache is three minutes that look exactly like a hang.
"""

from __future__ import annotations

import logging
import shutil
import subprocess
from pathlib import Path

from django.conf import settings

from apps.github.credentials.types import CredentialSource, RepoCredential
from apps.github.services import GithubConnectionTokenService
from apps.projects.services import JobLog
from apps.scaffolds.definition import ScaffoldDefinition
from apps.scaffolds.models import ScaffoldRecord, ScaffoldState
from apps.scaffolds.services.scaffold_outcome import ScaffoldOutcome
from apps.scaffolds.services.scaffold_readme import ScaffoldReadme
from apps.scaffolds.services.scaffold_records import ScaffoldRecords
from apps.scaffolds.services.scaffold_lock import ScaffoldLock
from apps.scaffolds.services.scaffold_spec import ScaffoldSpec

logger = logging.getLogger(__name__)

__all__ = ['ScaffoldRunner']

#: Where a scaffold is built, inside the volume both containers share.
SCAFFOLD_ROOT = 'scaffold'

#: What a screen asks for to watch this job's console.
PROGRESS_KIND = 'scaffold'

GIT_TIMEOUT_SECONDS = 300

COMMIT_MESSAGE = (
    'Scaffold the project\n\n'
    'Written by the Blacksmith CLI as the first step of a guided '
    'build. Everything after this is yours.'
)


class ScaffoldRunner:
    #: Scaffold states this is still owed work in. `AWAITING_REPO` is
    #: here because a build can get its repository by a route that
    #: never told the build — the ordinary project PATCH that setup
    #: uses to change a repository. Keying off the repository the
    #: project actually has beats hoping every writer of
    #: `repo_full_name` remembers a table it has never heard of.
    UNWRITTEN = frozenset({
        ScaffoldState.PENDING, ScaffoldState.AWAITING_REPO,
    })

    def __init__(self, *, transport=None, workspace: Path | None = None) -> None:
        self._transport = transport
        self._workspace = workspace or Path(
            getattr(settings, 'CODEBASE_WORKSPACE', '/workspace'),
        )

    def run(self, record: ScaffoldRecord) -> ScaffoldOutcome:
        """Clone, write, commit, push."""
        project = record.project
        console = JobLog(project_id=project.pk, kind=PROGRESS_KIND)
        console.open()

        starter = record.starter()
        if starter is None:
            return self._stop(
                record, console,
                said='There is no starter code to write any more.',
                reason='starter_gone',
            )

        if not project.repo_full_name:
            # Waiting, not broken. `AWAITING_REPO` is a state
            # `BuildStarter` sets on purpose for the catalogue path,
            # where the apprentice names the repository later in
            # setup. Marking it FAILED would put "that build didn't
            # finish" on the panel of a build that has not been asked
            # to start yet.
            logger.info(
                'scaffolds: %s has no repository yet', record.scaffold_label(),
            )
            return ScaffoldOutcome(ok=False, reason='no_repository')

        credential = self._credential_for(project)
        if credential is None:
            return self._stop(
                record, console,
                said='Connect your GitHub account and try again.',
                reason='github_not_connected',
            )

        refusal = ScaffoldSpec.refusal(record.backend_framework, record.frontend_framework)
        if refusal:
            return self._stop(record, console, said=refusal, reason='unknown_framework')

        work = self._workspace / SCAFFOLD_ROOT / str(project.pk)
        self._clear(work)

        written = self._write_scaffold(
            work=work,
            name=project.name,
            definition=starter.definition,
            console=console,
            # What they confirmed when they chose. A build started
            # before that choice existed has none, and the spec falls
            # back to what the definition assumes.
            project_type=record.project_type,
            backend_framework=record.backend_framework,
            frontend_framework=record.frontend_framework,
        )
        if written is None:
            return self._stop(
                record, console,
                said='We could not generate the starter code.',
                reason='scaffold_failed',
            )

        try:
            self._push(
                work=work,
                source=written,
                withhold=self.withheld_for(project),
                repo_full_name=project.repo_full_name,
                credential=credential,
                console=console,
                readme=ScaffoldReadme(
                    name=project.name,
                    scaffold=starter.definition,
                    project_type=record.project_type,
                    backend_framework=record.backend_framework,
                    frontend_framework=record.frontend_framework,
                    # A road map's own README leads, and the technical
                    # half goes under it. Blank for a plain scaffold,
                    # where the technical half is the whole of it.
                    intro=starter.readme,
                ).render(),
            )
        except subprocess.SubprocessError as exc:
            # `CalledProcessError` renders the whole argv, and the argv
            # carries the remote URL with a live token in it. That text
            # may not reach the log (a traceback would re-render it,
            # which is why this is not `logger.exception`) and above
            # all may not reach `Build.scaffold_error`, which
            # `BuildSerializer` serves to every member of the project.
            logger.error(
                'scaffolds: push failed for %s — %s',
                record.scaffold_label(),
                self._scrub(str(exc), credential.token),
            )
            return self._stop(
                record, console,
                said='GitHub would not take the first commit.',
                reason='push_failed',
            )

        record.mark_scaffold_ready()
        self._clear(work)
        console.write('Done. Your repository is ready.')
        console.finish(ok=True)
        logger.info(
            'scaffolds: pushed the scaffold for %s to %s',
            record.scaffold_label(), project.repo_full_name,
        )
        record.scaffold_landed()
        return ScaffoldOutcome(ok=True)

    @classmethod
    def owed(cls, project) -> ScaffoldRecord | None:
        """The record still waiting for a first commit, if any.

        One definition of "owed", asked by everything that needs it:
        the sandbox build before it clones, and the project serializer
        so a panel knows to show a console rather than a spinner. Two
        readers with two versions of this question is how a panel ends
        up watching a job it never renders.
        """
        for model in ScaffoldRecords.models():
            record = (
                model.objects
                .filter(project=project, scaffold_state__in=cls.UNWRITTEN)
                # No repository yet means there is nothing to write into,
                # which is a wait rather than a job.
                .exclude(project__repo_full_name='')
                .select_related('project')
                .first()
            )
            if record:
                return record
        return None

    @classmethod
    def owe_again(cls, project) -> bool:
        """Set a failed first commit back to owed, so the next sandbox
        build writes it rather than cloning an empty repository. True
        when there was one to set back.

        Most failures are somebody else's moment (a registry serving a
        package it has listed but not yet uploaded), so asking again is
        the whole remedy, and the setup panel's retry is how they ask.
        """
        return any([record.owe_scaffold_again() for record in cls._failed(project)])

    @staticmethod
    def _failed(project) -> list[ScaffoldRecord]:
        return [
            record for model in ScaffoldRecords.models()
            for record in model.objects.filter(project=project, scaffold_state=ScaffoldState.FAILED)
        ]

    @classmethod
    def writes_first_commit(cls, project) -> bool:
        """Whether this project's first commit is ours to write.

        Not "is it running": true before the CLI starts and still true
        after it has finished, which is what a panel needs. It decides
        whether to subscribe to the console at all, whether to show
        that console or a spinner while the sandbox builds, and which
        sentence to put on the receipt at the end — and a flag that
        went false at completion would take the finished log off the
        screen with it.

        Reads the rows the project already carries when they were
        selected with it, so a list endpoint pays no query per project
        for an answer most of them do not use.
        """
        return ScaffoldRecords.of(project) is not None

    @classmethod
    def run_if_pending(cls, project) -> ScaffoldOutcome | None:
        """Scaffold this project's repository, if it is waiting for one.

        `None` when there is nothing to do — an ordinary project, or a
        first commit that already landed. The sandbox build asks this
        before it clones, and a `None` means "carry on as normal".

        A first commit that failed still fails here until somebody asks
        for it again (`owe_again`): cloning the empty repository would
        call the project ready and take their retry away.
        """
        with ScaffoldLock(project.pk).held() as is_ours:
            record = cls.owed(project)
            if record:
                return cls().run(record) if is_ours else ScaffoldOutcome(ok=False, is_busy=True)
        if cls._failed(project):
            return ScaffoldOutcome(ok=False, reason='scaffold_failed')
        return None

    # ── the two halves ─────────────────────────────────────────────

    def _write_scaffold(
        self,
        *,
        work: Path,
        name: str,
        definition: ScaffoldDefinition,
        console: JobLog,
        project_type: str = '',
        backend_framework: str = '',
        frontend_framework: str = '',
    ) -> Path | None:
        """The CLI's output directory, or `None` if it did not run.

        `blacksmith init <name>` writes into a folder of its own, so
        what comes back is that folder rather than `work` itself.

        Every line it prints is forwarded as it arrives. That is the
        whole reason this hop streams: a cold npm cache is three
        minutes that look exactly like a hang.
        """
        argv = ScaffoldSpec.argv(
            name=name,
            scaffold=definition,
            project_type=project_type,
            backend_framework=backend_framework,
            frontend_framework=frontend_framework,
        )
        console.write(f'$ {" ".join(argv)}')

        ok = False
        for event in self._sidecar().scaffold(cwd=work / 'out', argv=argv):
            if event.get('kind') == 'log':
                console.write(event.get('line', ''))
                continue
            if event.get('kind') == 'done':
                ok = bool(event.get('ok'))
                if not ok:
                    logger.warning(
                        'scaffolds: the CLI did not finish — %s',
                        event.get('reason', 'no reason given'),
                    )
        if not ok:
            return None

        # Exit zero is not proof it wrote anything. The CLI asks for
        # whatever it was not given, and on a worker stdin is
        # /dev/null — it takes the EOF, prints nothing more and exits
        # zero with an empty directory behind it. Every answer is a
        # flag now (`ScaffoldSpec`), and this is the check that says so
        # when a future version grows a question we did not know about.
        made = [path for path in (work / 'out').iterdir() if path.is_dir()]
        if len(made) != 1:
            logger.warning(
                'scaffolds: the CLI exited cleanly but left %s '
                'directories in %s — it most likely stopped on a prompt',
                len(made), work / 'out',
            )
            console.write(
                'The starter code was not written. The last line above '
                'is where it stopped.',
            )
            return None
        return made[0]

    def _push(
        self,
        *,
        work: Path,
        source: Path,
        repo_full_name: str,
        credential: RepoCredential,
        console: JobLog,
        readme: str = '',
        withhold: tuple[str, ...] = (),
    ) -> None:
        clone = work / 'repo'
        from services.developer.github.remote_auth import RemoteAuth

        # The credential goes with each command that talks to GitHub,
        # never into the clone's `.git/config`.
        remote = RemoteAuth.split(credential.authenticated_url(repo_full_name))

        # Written into the same console the CLI's output went to. The
        # git half runs here rather than in the sidecar — that is where
        # the credential is — but a reader watching one job should see
        # one stream, not two with a gap in the middle.
        console.write(f'Cloning {repo_full_name}')
        self._git(['clone', '--depth', '1', remote.url, str(clone)], cwd=work, env=remote.env)

        console.write('Committing the starter code')
        self._copy_into(source=source, destination=clone, withhold=withhold)
        self._write_readme(clone=clone, readme=readme)
        self._git(['add', '-A'], cwd=clone)
        self._git(
            [
                '-c', f'user.name={settings.PRODUCT_NAME}',
                '-c', 'user.email=bot@theblacksmith.studio',
                'commit', '-m', COMMIT_MESSAGE,
            ],
            cwd=clone,
        )

        console.write(f'Pushing to {repo_full_name}')
        self._git(['push', 'origin', 'HEAD'], cwd=clone, env=remote.env)

    # ── internals ──────────────────────────────────────────────────

    @staticmethod
    def _scrub(text: str, token: str) -> str:
        """The same text with the credential taken out of it.

        Git is handed its token in a header, but a URL built from the
        credential can still reach a message, so anything that renders
        the command — an exception, a stderr tail — renders the
        token with it. Everything written anywhere a human or an API
        can read goes through here first.
        """
        return text.replace(token, '***') if token else text

    @staticmethod
    def _credential_for(project) -> RepoCredential | None:
        """The apprentice's own grant, or `None` if there is none.

        Theirs rather than the App installation's: the repository was
        made on their account moments ago and the App may not be on it
        yet. Built as a `RepoCredential` so the remote URL is written
        in the one place that knows its shape, and so the token never
        reaches a log — its `__repr__` redacts.
        """
        token = GithubConnectionTokenService().for_user(project.user)
        if not token:
            return None
        return RepoCredential(
            token=token,
            source=CredentialSource.OAUTH,
            identity=f'user:{project.user_id}',
        )

    def _sidecar(self):
        if self._transport is None:
            from services.developer.claude_code.transport import (
                SidecarTransport,
            )

            self._transport = SidecarTransport(workspace=self._workspace)
        return self._transport

    @staticmethod
    def _write_readme(*, clone: Path, readme: str) -> None:
        """The project's README, over the stub GitHub made.

        Written after the copy rather than before it, so it wins
        whatever the CLI decided to put there — which is nothing: the
        CLI ships no README template, so without this the first file
        anybody opens is GitHub's stub, containing the repository's own
        name on a line by itself.

        What goes in it is `ScaffoldReadme`'s decision, because it
        depends on the shape that was written.
        """
        if not readme.strip():
            return
        (clone / 'README.md').write_text(readme)

    #: What an apprentice's repository is written without: the AI coding
    #: setup the CLI writes. With it, a coding assistant pointed at the
    #: repository can do the tickets end to end, and the work is meant to
    #: be theirs. No platform agent reads these files.
    LEARNER_WITHHELD: tuple[str, ...] = ('.claude', 'CLAUDE.md')

    @classmethod
    def withheld_for(cls, project) -> tuple[str, ...]:
        return cls.LEARNER_WITHHELD if project.is_apprenticeship else ()

    @staticmethod
    def _copy_into(*, source: Path, destination: Path, withhold: tuple[str, ...] = ()) -> None:
        """Everything the CLI wrote, except its own git history and
        anything withheld, at any depth.

        A scaffold generated with `git init` already run would drop a
        second repository inside theirs, and `.git` copied over a
        clone's is how a push starts rejecting everything.
        """
        skipped = {'.git', *withhold}
        for entry in source.iterdir():
            if entry.name in skipped:
                continue
            target = destination / entry.name
            if entry.is_dir():
                shutil.copytree(entry, target, dirs_exist_ok=True, ignore=shutil.ignore_patterns(*withhold))
            else:
                shutil.copy2(entry, target)

    @staticmethod
    def _git(argv: list[str], *, cwd: Path, env: dict[str, str] | None = None) -> None:
        """One git command, hardened the way every other git call in
        this codebase is.

        `Repository.SAFE_CONFIG` and `Repository.env()` rather than a
        second opinion: hooks off, `protocol.ext` off, LFS filters
        neutered, and an environment allowlist so a cloned
        `.git/config` cannot point the next command at whatever the
        worker's env holds. This clones a repository we have just
        handed a token for — it is not the place to run git with less
        care than the sandbox does.
        """
        from services.developer.github.repository import Repository

        subprocess.run(
            ['git', *Repository.SAFE_CONFIG, *argv],
            cwd=cwd,
            check=True,
            capture_output=True,
            text=True,
            timeout=GIT_TIMEOUT_SECONDS,
            # No shell, and nothing to ask: a credential prompt on a
            # worker is a job that hangs for its whole timeout.
            shell=False,
            stdin=subprocess.DEVNULL,
            env={**Repository.env(), **(env or {})},
        )

    @staticmethod
    def _clear(path: Path) -> None:
        shutil.rmtree(path, ignore_errors=True)

    def _stop(
        self, record: ScaffoldRecord, console: JobLog, *, said: str,
        reason: str,
    ) -> ScaffoldOutcome:
        """Give up, saying so on the console and on the row.

        Two places on purpose: the console is what somebody watching
        reads and forgets, the row's own error is what is still there
        tomorrow.
        """
        console.finish(ok=False, reason=said)
        record.mark_scaffold_failed(reason)
        logger.warning(
            'scaffolds: scaffold failed for %s — %s',
            record.scaffold_label(), reason,
        )
        return ScaffoldOutcome(ok=False, reason=reason)
