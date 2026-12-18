"""Mounted under `/api/organizations/`: the apps installed in a workspace."""

from django.urls import path

from apps.studio_apps.views import AppInstallationDetailView, AppInstallationListView

urlpatterns = [
    path('<uuid:org_id>/apps/', AppInstallationListView.as_view(), name='organization-apps'),
    path('<uuid:org_id>/apps/<uuid:installation_id>/', AppInstallationDetailView.as_view(), name='organization-app'),
]
