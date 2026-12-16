"""`InstanceChecks`: every check, in one registry, run with time limits.

The wizard's checklist, the admin's Instance health page and `manage.py
check_instance` all read this one list, so they can never disagree.
"""

from __future__ import annotations

import logging
import time
from concurrent.futures import ThreadPoolExecutor
from concurrent.futures import TimeoutError as FutureTimeout

from django.db import connections

from apps.instance.services.checks.beat_check import BeatCheck
from apps.instance.services.checks.check_context import CheckContext
from apps.instance.services.checks.check_finding import CheckFinding
from apps.instance.services.checks.check_kind import CheckKind
from apps.instance.services.checks.check_result import CheckResult
from apps.instance.services.checks.clock_check import ClockCheck
from apps.instance.services.checks.database_check import DatabaseCheck
from apps.instance.services.checks.debug_check import DebugCheck
from apps.instance.services.checks.encryption_key_check import EncryptionKeyCheck
from apps.instance.services.checks.https_check import HttpsCheck
from apps.instance.services.checks.instance_check import InstanceCheck
from apps.instance.services.checks.migrations_check import MigrationsCheck
from apps.instance.services.checks.redis_check import RedisCheck
from apps.instance.services.checks.sandboxes_check import SandboxesCheck
from apps.instance.services.checks.search_check import SearchCheck
from apps.instance.services.checks.secret_key_check import SecretKeyCheck
from apps.instance.services.checks.site_address_check import SiteAddressCheck
from apps.instance.services.checks.vector_extension_check import VectorExtensionCheck
from apps.instance.services.checks.workers_check import WorkersCheck

logger = logging.getLogger(__name__)


class InstanceChecks:
    CHECKS: tuple[type[InstanceCheck], ...] = (
        SecretKeyCheck, EncryptionKeyCheck, DebugCheck, SiteAddressCheck,
        HttpsCheck,
        DatabaseCheck, VectorExtensionCheck, MigrationsCheck,
        RedisCheck, WorkersCheck, BeatCheck,
        SandboxesCheck,
        SearchCheck,
        ClockCheck,
    )

    def run(
        self, *, context: CheckContext | None = None, kind: CheckKind | None = None, keys: tuple[str, ...] = (),
    ) -> list[CheckResult]:
        """Every check (or every one of `kind`, or those named in `keys`), at
        once, each within its own time limit, in the registry's order."""
        context = context or CheckContext()
        checks = [
            check() for check in self.CHECKS
            if (kind is None or check.kind is kind) and (not keys or check.key in keys)
        ]
        pool = ThreadPoolExecutor(max_workers=len(checks) or 1)
        try:
            started = time.monotonic()
            futures = [pool.submit(self._run_one, check, context) for check in checks]
            return [self._result(check, self._wait(future, check, started)) for check, future in zip(checks, futures)]
        finally:
            # A check past its limit is left to finish on its own; nothing waits for it.
            pool.shutdown(wait=False, cancel_futures=True)

    @staticmethod
    def _run_one(check: InstanceCheck, context: CheckContext) -> CheckFinding:
        try:
            return check.run(context)
        except Exception:  # noqa: BLE001 — a crashed check is a failed one
            logger.warning('instance check %s crashed', check.key, exc_info=True)
            return CheckFinding.failed('The check could not run.', 'See the backend logs for the full error.')
        finally:
            connections.close_all()

    @staticmethod
    def _wait(future, check: InstanceCheck, started: float) -> CheckFinding:
        """Each limit runs from when every check started, so the waits never add up."""
        try:
            return future.result(timeout=max(started + check.timeout - time.monotonic(), 0))
        except FutureTimeout:
            return CheckFinding.failed(
                f'No answer within {check.timeout:g} seconds.',
                'The service may be starting; check again in a minute, or read its logs.',
            )

    @staticmethod
    def _result(check: InstanceCheck, found: CheckFinding) -> CheckResult:
        return CheckResult(
            key=check.key, title=check.title, group=check.group, kind=check.kind,
            status=found.status, finding=found.finding, fix=found.fix,
        )
