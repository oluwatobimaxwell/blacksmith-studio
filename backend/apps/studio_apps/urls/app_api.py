"""Mounted under `/api/apps/`: Studio's API for apps, under each dated version Studio supports."""

from django.urls import include, path

from apps.studio_apps.manifests import ManifestReader
from apps.studio_apps.views.app_backend_boot import AppBackendBootView
from apps.studio_apps.views.api import (
    AppArtifactDetailView,
    AppArtifactListView,
    AppServerView,
    AppSprintListView,
    AppTicketDetailView,
    AppTicketListView,
)

_dated = [
    path('tickets/', AppTicketListView.as_view(), name='app-api-tickets'),
    path('tickets/<uuid:pk>/', AppTicketDetailView.as_view(), name='app-api-ticket'),
    path('sprints/', AppSprintListView.as_view(), name='app-api-sprints'),
    path('artifacts/', AppArtifactListView.as_view(), name='app-api-artifacts'),
    path('artifacts/<uuid:pk>/', AppArtifactDetailView.as_view(), name='app-api-artifact'),
    path('server/<path:path>', AppServerView.as_view(), name='app-api-server'),
]

urlpatterns = [
    path('backend/boot/', AppBackendBootView.as_view(), name='app-backend-boot'),
] + [path(f'{studio_api}/', include(_dated), {'studio_api': studio_api}) for studio_api in ManifestReader.STUDIO_APIS]
