"""`GET /api/organizations/<org_id>/apps/<installation_id>/audit/export/`: the app's audit log as a CSV file."""

from __future__ import annotations

from django.http import HttpResponse
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import extend_schema

from apps.studio_apps.services.app_audit_export import AppAuditExport
from apps.studio_apps.views.workspace_installation_view import WorkspaceInstallationView

__all__ = ['AppAuditExportView']


class AppAuditExportView(WorkspaceInstallationView):
    @extend_schema(responses={(200, 'text/csv'): OpenApiTypes.STR})
    def get(self, request, org_id, installation_id):
        installation = self.installation()
        export = AppAuditExport()
        response = HttpResponse(export.csv(installation), content_type='text/csv')
        response['Content-Disposition'] = f'attachment; filename="{export.filename(installation)}"'
        return response
