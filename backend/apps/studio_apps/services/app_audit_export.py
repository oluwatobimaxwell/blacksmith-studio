"""`AppAuditExport`: an installation's audit log as a CSV file, its whole 180 days, newest first."""

from __future__ import annotations

import csv
import io
import json

from apps.studio_apps.models import AppAuditEntry, AppInstallation
from apps.studio_apps.serializers.app_audit_entry import AppAuditEntrySerializer

__all__ = ['AppAuditExport']


class AppAuditExport:
    COLUMNS = ('created_at', 'action', 'outcome', 'target', 'version', 'user', 'project', 'details')

    def csv(self, installation: AppInstallation) -> str:
        entries = AppAuditEntry.objects.filter(installation=installation).select_related(
            'app_version', 'user', 'project'
        )
        out = io.StringIO()
        writer = csv.DictWriter(out, fieldnames=self.COLUMNS, extrasaction='ignore')
        writer.writeheader()
        for entry in entries.iterator():
            row = AppAuditEntrySerializer(entry).data
            writer.writerow({**row, 'details': json.dumps(row['details'], sort_keys=True)})
        return out.getvalue()

    @staticmethod
    def filename(installation: AppInstallation) -> str:
        return f'{installation.app.key}-audit.csv'
