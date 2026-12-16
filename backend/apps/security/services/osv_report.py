"""`OsvReport` — OSV-Scanner's JSON, as findings: one per vulnerable package and advisory."""

from __future__ import annotations

import json
from typing import Any

from apps.security.enums import FindingKind, Severity
from apps.security.services.found_finding import FoundFinding
from apps.security.services.tree_path import TreePath

__all__ = ['OsvReport']

TOOL = 'osv-scanner'


class OsvReport:
    """A package with several advisories that OSV groups as one (the same flaw under a GHSA and a CVE) is one
    finding, named after its first id. The package's version is left out of what makes it the same finding, so an
    upgrade that is still vulnerable keeps its history, and one that is not marks it fixed."""

    def __init__(self, tree: str) -> None:
        self._paths = TreePath(tree)

    def findings(self, raw: str) -> list[FoundFinding]:
        report = json.loads(raw or '{}')
        found = []
        for result in report.get('results') or []:
            path = self._paths.relative((result.get('source') or {}).get('path') or '')
            for entry in result.get('packages') or []:
                package = entry.get('package') or {}
                advisories = {each.get('id'): each for each in entry.get('vulnerabilities') or []}
                for group in entry.get('groups') or []:
                    found.append(self._finding(path, package, group, advisories))
        return found

    def _finding(self, path: str, package: dict[str, Any], group: dict[str, Any], advisories: dict[str, Any]) -> FoundFinding:
        ids = group.get('ids') or ['unknown']
        advisory = advisories.get(ids[0]) or {}
        name, version, ecosystem = package.get('name', ''), package.get('version', ''), package.get('ecosystem', '')
        return FoundFinding(
            kind=FindingKind.DEPENDENCY,
            tool=TOOL,
            rule=ids[0],
            severity=self.severity_of(group.get('max_severity')),
            title=advisory.get('summary') or f'{name} {version} has a known vulnerability',
            description=(advisory.get('details') or '')[:4000],
            location={
                'path': path, 'package': name, 'version': version, 'ecosystem': ecosystem,
                'aliases': sorted(group.get('aliases') or [])[:10],
                'fixed_in': self._fixed_in(advisory, name),
            },
            identity=f'{path}|{ecosystem}|{name}',
        )

    @staticmethod
    def severity_of(score: Any) -> str:
        """CVSS's own bands. An advisory with no score counts as medium: unknown is not safe."""
        try:
            value = float(score)
        except (TypeError, ValueError):
            return Severity.MEDIUM
        if value >= 9:
            return Severity.CRITICAL
        if value >= 7:
            return Severity.HIGH
        if value >= 4:
            return Severity.MEDIUM
        return Severity.LOW

    @staticmethod
    def _fixed_in(advisory: dict[str, Any], name: str) -> list[str]:
        """The versions that fix it, for this package, as the advisory lists them."""
        fixed = []
        for affected in advisory.get('affected') or []:
            if (affected.get('package') or {}).get('name') != name:
                continue
            for each in affected.get('ranges') or []:
                fixed.extend(event['fixed'] for event in each.get('events') or [] if event.get('fixed'))
        return sorted(set(fixed))[:5]
