"""`AgentFindings` — the security teammate reading a project's findings, muting them and writing their fix tickets, in
words, as the people on the project do in its Security center."""

from __future__ import annotations

from typing import Any

from utils.plural import plural
from utils.uuid_text import UuidText

from apps.security.enums import FindingStatus, Severity
from apps.security.exceptions import FixTicketRefused
from apps.security.models import SecurityFinding
from apps.security.services.finding_triage import FindingTriage
from apps.security.services.fix_ticket_text import FixTicketText
from apps.security.services.fix_tickets import FixTickets

__all__ = ['AgentFindings']

#: The most findings one listing gives, worst first, so a project with hundreds of advisories stays readable.
LISTING_LIMIT = 100


class AgentFindings:
    def __init__(self, project: Any) -> None:
        self._project = project

    def listing(self, status: str = '') -> tuple[str, int]:
        """The findings of one status, open by default, worst first: each one's id, severity, kind, title, where it
        is and its fix ticket."""
        status = status or FindingStatus.OPEN
        if status not in FindingStatus.values:
            return f'`status` is one of {", ".join(FindingStatus.values)}.', 400
        findings = sorted(
            self._findings().filter(status=status).select_related('fix_task'),
            key=lambda finding: (Severity.rank(finding.severity), finding.title),
        )
        if not findings:
            return f'The project has no {FindingStatus(status).label.lower()} findings.', 200
        shown = findings[:LISTING_LIMIT]
        lines = [self._line(finding) for finding in shown]
        more = f'\n\n{len(findings) - len(shown)} more, less severe, not listed.' if len(findings) > len(shown) else ''
        return f'{len(findings)} {FindingStatus(status).label.lower()} findings, worst first:\n' + '\n'.join(lines) + more, 200

    def read(self, finding_id: str) -> tuple[str, int]:
        """One finding in full: what the scanner said, where it is, what to change and how to know it is fixed."""
        finding = self._find(finding_id)
        if finding is None:
            return 'No finding of this project has that id. Call `security_findings` for their ids.', 404
        location = '\n'.join(f'- {key}: {value}' for key, value in finding.location.items() if value not in ('', None, []))
        parts = [
            f'# {finding.title}',
            f'Severity: {finding.get_severity_display()} · Kind: {finding.get_kind_display()} · Status: {finding.get_status_display()}',
            f'Found by {finding.tool}, rule {finding.rule}.',
            f'## Location\n\n{location or "- the repository"}',
            f'## What the scanner said\n\n{finding.description or "Nothing beyond its title."}',
            f'## The fix\n\n{FixTicketText([finding]).description}',
        ]
        if finding.muted_note:
            parts.append(f'## Why it was muted\n\n{finding.muted_note}')
        if finding.fix_task is not None:
            parts.append(f'## Fix ticket\n\n{finding.fix_task.code}: {finding.fix_task.title}')
        return '\n\n'.join(parts), 200

    def mute(self, finding_ids: Any, note: str) -> tuple[str, int]:
        """Open findings muted, with why, kept on each as the Muted tab shows it."""
        ids = self._ids(finding_ids)
        if not ids:
            return 'Name the findings to mute by their ids from `security_findings`.', 400
        if not note.strip():
            return 'Say why they are not a problem here: it is kept on each finding for the team.', 400
        muted = FindingTriage.set_muted(self._project, ids, True, note)
        if not muted:
            return 'None of those findings is open, so none was muted.', 409
        return f"Muted {plural(muted, 'finding')}, with your reason kept on each.", 200

    def write_fix_ticket(self, finding_ids: Any, user: Any) -> tuple[str, int]:
        """A ticket in the backlog for what one fix clears, as the Security center writes one."""
        ids = self._ids(finding_ids)
        if not ids:
            return 'Name the findings the fix clears by their ids from `security_findings`.', 400
        try:
            task = FixTickets().create(self._project, ids, user=user)
        except FixTicketRefused as refused:
            return str(refused), 409
        return f'Wrote {task.code}: {task.title}, in the backlog.', 200

    @staticmethod
    def _ids(finding_ids: Any) -> list[str]:
        return [str(each) for each in finding_ids if UuidText.is_valid(each)] if isinstance(finding_ids, list) else []

    def _findings(self):
        return SecurityFinding.objects.filter(project=self._project)

    def _find(self, finding_id: str) -> SecurityFinding | None:
        if not UuidText.is_valid(finding_id):
            return None
        return self._findings().select_related('fix_task').filter(pk=finding_id).first()

    @staticmethod
    def _line(finding: SecurityFinding) -> str:
        ticket = f' · ticket {finding.fix_task.code}' if finding.fix_task is not None else ''
        return (
            f'- {finding.pk} · {finding.get_severity_display()} · {finding.get_kind_display()} · {finding.title} · '
            f'{FixTicketText.where_of(finding)}{ticket}'
        )
