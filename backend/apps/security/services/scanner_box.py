"""`ScannerBox` — a sandbox of the scanner image, for one scan of a project's default branch."""

from __future__ import annotations

import logging
import secrets
from contextlib import ExitStack
from dataclasses import replace
from typing import Any

from django.utils import timezone

# Git, kept from running anything the repository supplies: the agent sandbox's own flags.
from services.developer.container.sandbox import HARDENED

from apps.security.exceptions import ScannerBusy, ScannerError

__all__ = ['ScannerBox']

logger = logging.getLogger(__name__)

TREE = '/scan/tree'
DB = '/scan/db'
OSV_REPORT = '/scan/osv.json'
LEAKS_REPORT = '/scan/leaks.json'
#: The scanner's working folder, which KICS writes its paths relative to.
WORKDIR = '/scan'
KICS = '/opt/kics/kics'
KICS_OUT = '/scan/kics'
#: KICS's results that are not about security: its notes, and how a container reports its health.
KICS_LEFT_OUT = (
    '--exclude-severities', 'info', '--exclude-categories', 'Availability',
    '--exclude-queries', 'b03a748a-542d-44f4-bb86-9199ab4fd2d5',
)
#: One database into its folder, printing the status our storage answered with. Not `curl -f`: a refusal's own words,
#: such as why a signed address was turned down, land in the file, so they can be logged. The path and the address
#: are arguments, never part of the script.
FETCH = 'mkdir -p "$(dirname "$1")" && curl -sS --max-time 300 -o "$1" -w "%{http_code}" "$2"'
DATABASES_FAILED = 'The vulnerability databases could not be fetched.'


class ScannerBox:
    """A container of its own, gone when the scan is: it reads customers' code, and a flaw in a scanner must not land
    anywhere that holds more than this one repository. The tree arrives through the git gate under a grant that may
    read and never push (its branch is empty), and the only other thing the container fetches is our copy of the
    vulnerability databases. Nothing the repository supplies is run: every command is ours.

    Used as a context manager, so the container and its row are taken away whatever happens."""

    def __init__(self, project: Any) -> None:
        self._project = project
        self._record = None
        self._operation = None
        self._handle = None
        self._engine = None
        self._gate = ExitStack()

    def __enter__(self) -> 'ScannerBox':
        from apps.sandboxes.enums import OperationKind, SandboxImage, SandboxState
        from apps.sandboxes.models import Sandbox, SandboxOperation
        from apps.sandboxes.services import SandboxService
        from services.developer.container import AgentSandbox, ContainerEngine, ContainerError, NotYet
        from services.developer.container.ref import ROLE_LABEL

        self._record = Sandbox.objects.create(project=self._project, state=SandboxState.PENDING, image=SandboxImage.SCANNER)
        # Leased, so the reconciler never takes it away to make room while it scans.
        self._operation = SandboxOperation.objects.create(sandbox=self._record, kind=OperationKind.SCAN)
        ref = SandboxService.ref_for(self._record)
        spec = replace(
            AgentSandbox.default_spec(), image=SandboxImage.SCANNER.reference, name=ref.container_name,
            labels=(*ref.labels, (ROLE_LABEL, SandboxImage.SCANNER.value)), cpus=1.0, memory_mb=2048,
            # The launcher starts nothing without one. Nothing in the scanner answers to it, so it is never kept.
            sidecar_token=secrets.token_urlsafe(32),
        )
        self._engine = ContainerEngine.default()
        try:
            self._handle = self._engine.create(spec)
        except NotYet as exc:
            # Nothing ran: the row and its lease go, rather than a failed sandbox for every time it asked.
            self._record.delete()
            raise ScannerBusy() from exc
        except ContainerError as exc:
            self._end(SandboxState.FAILED)
            raise ScannerError('A machine to scan on could not be started. Scan again to retry.') from exc
        self._record.container_id, self._record.endpoint = self._handle.id, self._handle.endpoint
        self._record.state, self._record.ready_at = SandboxState.READY, timezone.now()
        self._record.save(update_fields=['container_id', 'endpoint', 'state', 'ready_at', 'updated_at'])
        # Revoked when the scan ends, so the read grant outlives it by nothing.
        self._clone_url = self._gate.enter_context(SandboxService.through_gate(self._record, branch=''))
        return self

    def __exit__(self, *exc_info: Any) -> None:
        from apps.sandboxes.enums import SandboxState

        self._gate.close()
        if self._handle is not None:
            self._engine.remove(self._handle)
        self._end(SandboxState.FAILED if exc_info[0] else SandboxState.FINISHED)

    # ── the steps ──────────────────────────────────────────────────

    def clone(self) -> str:
        """The default branch, whole history and all (secrets are looked for in it). Its commit."""
        self._run(['git', *HARDENED, 'clone', '--no-tags', '--quiet', self._clone_url, TREE], 'The code could not be copied in.')
        return self._run(['git', '-C', TREE, 'rev-parse', 'HEAD'], 'The code could not be read.').strip()

    def files(self) -> list[str]:
        return self._run(['git', '-C', TREE, 'ls-files'], 'The code could not be read.').splitlines()

    def fetch_databases(self, urls: dict[str, str]) -> None:
        """Each ecosystem's database where OSV-Scanner looks for it offline."""
        for ecosystem, url in urls.items():
            target = f'{DB}/osv-scalibr/{ecosystem}/all.zip'
            status = self._run(['sh', '-c', FETCH, 'fetch', target, url], DATABASES_FAILED).strip()
            if status != '200':
                # The address itself is never logged: it is signed.
                _, refusal = self._engine.run_in(self._handle, ['head', '-c', '1000', target])
                logger.warning('security: the OSV database for %s was refused with %s: %s', ecosystem, status, refusal)
                raise ScannerError(DATABASES_FAILED)

    def scan_packages(self) -> str:
        """OSV-Scanner's JSON over the tree, offline. It exits 1 when it finds something, so the report is read from
        its file rather than its exit code."""
        code, output = self._engine.run_in(self._handle, [
            'env', f'OSV_SCANNER_LOCAL_DB_CACHE_DIRECTORY={DB}',
            'osv-scanner', 'scan', 'source', '-r', '--offline', '--format', 'json', '--output', OSV_REPORT, TREE,
        ])
        if code not in (0, 1):
            logger.warning('security: osv-scanner exited %s: %s', code, output[-500:])
            raise ScannerError('The packages could not be scanned.')
        return self._run(['cat', OSV_REPORT], 'The packages could not be scanned.')

    def scan_secrets(self) -> str:
        """Gitleaks's JSON over the whole history, every secret redacted before it is written."""
        self._run([
            'gitleaks', 'git', TREE, '--redact', '--no-banner', '--report-format', 'json',
            '--report-path', LEAKS_REPORT, '--exit-code', '0', '--log-level', 'error',
        ], 'The code could not be scanned for secrets.')
        return self._run(['cat', LEAKS_REPORT], 'The code could not be scanned for secrets.')

    def scan_config(self) -> str:
        """KICS's JSON over the tree's Dockerfiles, Compose files, CI workflows and infrastructure code, offline and
        without its own secrets search."""
        self._run([
            KICS, 'scan', '-p', TREE, '-o', KICS_OUT, '--report-formats', 'json', '--output-name', 'kics', '--no-progress',
            '--disable-secrets', '--ignore-on-exit', 'all', '--log-level', 'error', *KICS_LEFT_OUT,
        ], 'The configuration could not be scanned.')
        return self._run(['cat', f'{KICS_OUT}/kics.json'], 'The configuration could not be scanned.')

    def versions(self) -> dict[str, str]:
        lines = self._run(['cat', '/etc/scanner-versions'], 'The scanner could not be read.').splitlines()
        return dict(line.split(' ', 1) for line in lines if ' ' in line)

    def _run(self, argv: list[str], failure: str) -> str:
        code, output = self._engine.run_in(self._handle, argv)
        if code != 0:
            logger.warning('security: %s exited %s: %s', argv[0], code, output[-500:])
            raise ScannerError(failure)
        return output

    def _end(self, state: str) -> None:
        self._operation.ended_at = timezone.now()
        self._operation.save(update_fields=['ended_at', 'updated_at'])
        self._record.state, self._record.ended_at = state, timezone.now()
        self._record.save(update_fields=['state', 'ended_at', 'updated_at'])
