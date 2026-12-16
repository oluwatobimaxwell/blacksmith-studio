"""`FixTicketText` — what a fix ticket says: what to change, where, what it clears, and how to know it worked."""

from __future__ import annotations

from apps.security.enums import FindingKind
from apps.sprints.models import Task

from apps.security.models import SecurityFinding
from apps.security.services.version_order import VersionOrder

__all__ = ['FixTicketText']

#: What to do about each kind, when the finding names no fix of its own.
CHANGE = {
    FindingKind.SECRET: 'Revoke it where it was made, give the code a new one through its settings, then remove it from the history.',
    FindingKind.CONFIG: 'Change the setting as described.',
    FindingKind.INFRASTRUCTURE: 'Change how the service runs as described, then redeploy.',
    FindingKind.CODE: 'Change the code as described.',
}
DONE_WHEN = 'Done when a security scan of the default branch no longer finds it.'
#: As long as a ticket's title may be.
TITLE_LENGTH = Task._meta.get_field('title').max_length


class FixTicketText:
    """For the findings one fix clears: a package's advisories in one lockfile, or one secret, setting or problem in an
    environment. Plain words for whoever picks it up, person or teammate."""

    def __init__(self, findings: list[SecurityFinding]) -> None:
        self._findings = findings
        self._first = findings[0]
        self._where = self.where_of(self._first)

    @property
    def title(self) -> str:
        first = self._first
        if first.kind == FindingKind.DEPENDENCY:
            title = f"Upgrade {first.location.get('package', 'a package')} in {self._where}"
        elif first.kind == FindingKind.SECRET:
            title = f'Revoke the secret committed in {self._where}'
        else:
            title = f'Fix: {first.title}'
        return title[:TITLE_LENGTH]

    @property
    def description(self) -> str:
        lines = [self._change(), '', f'Where: {self._where}', '', 'What it clears:']
        lines += [f'- {finding.get_severity_display()}: {finding.title}' for finding in self._findings]
        return '\n'.join([*lines, '', DONE_WHEN])

    def _change(self) -> str:
        first = self._first
        if first.kind == FindingKind.DEPENDENCY:
            target = VersionOrder.upgrade_target(
                first.location.get('version', ''), [finding.location.get('fixed_in') or [] for finding in self._findings],
            )
            to = f' to {target} or later' if target else ''
            return f"Upgrade {first.location.get('package', 'the package')} from {first.location.get('version', 'its version')}{to}."
        return first.location.get('fix') or CHANGE.get(first.kind, 'Fix it as described.')

    @staticmethod
    def where_of(finding: SecurityFinding) -> str:
        """Where a finding is: its environment and service, else its file and line, else its file."""
        location = finding.location
        if location.get('environment'):
            return ' · '.join(part for part in (location['environment'], location.get('service')) if part)
        line = location.get('line')
        return f"{location.get('path', '')}:{line}" if line else location.get('path', '') or 'the repository'
