"""`KicsReport` — KICS's JSON, as findings: one per misconfiguration, where it is in which file."""

from __future__ import annotations

import json
from typing import Any

from apps.security.enums import FindingKind, Severity
from apps.security.services.found_finding import FoundFinding
from apps.security.services.tree_path import TreePath
from apps.security.services.vendored_paths import VendoredPaths

__all__ = ['KicsReport']

TOOL = 'kics'

#: KICS's severities; its INFO results are left out of the scan, and any other counts as low.
SEVERITY = {'CRITICAL': Severity.CRITICAL, 'HIGH': Severity.HIGH, 'MEDIUM': Severity.MEDIUM, 'LOW': Severity.LOW}


class KicsReport:
    """Dockerfiles, Compose files, CI workflows, Kubernetes and Terraform, read for how they are set up rather than
    for secrets (Gitleaks has those). A query in a file, at the setting it flags, is the same finding from one scan to
    the next: the line can move as the file is edited, the setting cannot."""

    def __init__(self, tree: str, workdir: str) -> None:
        #: KICS writes its paths relative to its working folder.
        self._paths = TreePath(tree, workdir)

    def findings(self, raw: str) -> list[FoundFinding]:
        report = json.loads(raw or '{}')
        found = [self._finding(query, place) for query in report.get('queries') or [] for place in query.get('files') or []]
        # KICS's own exclusions miss a vendored folder below the top, so other people's files are dropped here.
        return [finding for finding in found if not VendoredPaths.holds(finding.location['path'])]

    def _finding(self, query: dict[str, Any], place: dict[str, Any]) -> FoundFinding:
        path = self._paths.relative(place.get('file_name') or '')
        name = query.get('query_name') or 'Unsafe setting'
        return FoundFinding(
            kind=FindingKind.CONFIG,
            tool=TOOL,
            rule=query.get('query_id') or name,
            severity=SEVERITY.get((query.get('severity') or '').upper(), Severity.LOW),
            title=name,
            description=' '.join(part for part in (query.get('description'), place.get('actual_value')) if part)[:4000],
            location={
                'path': path,
                'line': place.get('line') or 0,
                'platform': query.get('platform') or '',
                'category': query.get('category') or '',
                'fix': place.get('expected_value') or '',
                'docs': query.get('query_url') or '',
            },
            identity=f"{path}|{place.get('search_key') or place.get('line')}",
        )
