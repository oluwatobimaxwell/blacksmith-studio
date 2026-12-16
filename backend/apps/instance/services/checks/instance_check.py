from __future__ import annotations

from apps.instance.services.checks.check_context import CheckContext
from apps.instance.services.checks.check_finding import CheckFinding
from apps.instance.services.checks.check_group import CheckGroup
from apps.instance.services.checks.check_kind import CheckKind


class InstanceCheck:
    """One thing the running instance needs. A subclass names itself and
    says what it found; the runner adds the time limit."""

    key: str
    title: str
    group: CheckGroup
    kind: CheckKind
    #: Seconds before the check is given up on and reported as failed.
    timeout: float = 5

    def run(self, context: CheckContext) -> CheckFinding:
        raise NotImplementedError
