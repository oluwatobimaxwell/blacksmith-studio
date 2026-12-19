"""`GET /api/organizations/<org_id>/apps/<installation_id>/audit/`: what an installed app did and what was done to it,
newest first, a page at a time."""

from __future__ import annotations

from rest_framework.generics import ListAPIView

from apps.studio_apps.filters import AppAuditFilter
from apps.studio_apps.models import AppAuditEntry
from apps.studio_apps.serializers import AppAuditEntrySerializer
from apps.studio_apps.views.workspace_installation_view import WorkspaceInstallationView

__all__ = ['AppAuditListView']


class AppAuditListView(WorkspaceInstallationView, ListAPIView):
    serializer_class = AppAuditEntrySerializer
    filterset_class = AppAuditFilter

    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False):
            return AppAuditEntry.objects.none()
        return AppAuditEntry.objects.filter(installation=self.installation()).select_related(
            'app_version', 'user', 'project'
        )
