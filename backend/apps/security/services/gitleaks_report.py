"""`GitleaksReport` — Gitleaks's JSON, as findings: one per secret, where it was committed."""

from __future__ import annotations

import json
from typing import Any

from apps.security.enums import FindingKind, Severity
from apps.security.services.found_finding import FoundFinding
from apps.security.services.tree_path import TreePath

__all__ = ['GitleaksReport']

TOOL = 'gitleaks'


class GitleaksReport:
    """Read from the repository's history, so a key committed and since deleted is still found: it was public to
    anyone with the repository, and has to be revoked, not only removed. The commit is what makes it the same finding
    from one scan to the next: the line it is on in that commit never moves. The secret itself is never read: Gitleaks redacts it, and this keeps
    only where it is and what kind it is."""

    def __init__(self, tree: str) -> None:
        self._paths = TreePath(tree)

    def findings(self, raw: str) -> list[FoundFinding]:
        return [self._finding(leak) for leak in json.loads(raw or '[]') or []]

    def _finding(self, leak: dict[str, Any]) -> FoundFinding:
        path = self._paths.relative(leak.get('File') or '')
        rule = leak.get('RuleID') or 'secret'
        commit = leak.get('Commit') or ''
        line = leak.get('StartLine') or 0
        return FoundFinding(
            kind=FindingKind.SECRET,
            tool=TOOL,
            rule=rule,
            severity=Severity.HIGH,
            title=f"A {rule.replace('-', ' ')} is committed in {path}",
            description=leak.get('Description') or '',
            location={'path': path, 'line': line, 'commit': commit[:40]},
            identity=f'{commit}|{path}|{line}',
        )
