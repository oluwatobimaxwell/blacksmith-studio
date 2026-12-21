"""Mounted under `/api/organizations/`: the apps installed in a workspace."""

from django.urls import path

from apps.studio_apps.views import (
    AppAuditExportView,
    AppAuditListView,
    AppBuildChatView,
    AppBuildListView,
    AppBundleGrantView,
    AppBundleReviewView,
    AppBundleView,
    AppHostingView,
    AppInstallationDetailView,
    AppInstallationListView,
    AppPublishView,
    AppSourceDownloadView,
    AppSourceListView,
    AppSourceRestoreView,
)

urlpatterns = [
    path('<uuid:org_id>/apps/', AppInstallationListView.as_view(), name='organization-apps'),
    path('<uuid:org_id>/apps/hosting/', AppHostingView.as_view(), name='organization-apps-hosting'),
    path('<uuid:org_id>/apps/builds/', AppBuildListView.as_view(), name='organization-apps-builds'),
    path(
        '<uuid:org_id>/apps/builds/<uuid:app_id>/chats/', AppBuildChatView.as_view(), name='organization-app-build-chats'
    ),
    path(
        '<uuid:org_id>/apps/builds/<uuid:app_id>/publish/', AppPublishView.as_view(), name='organization-app-publish'
    ),
    path('<uuid:org_id>/apps/bundles/', AppBundleView.as_view(), name='organization-apps-bundles'),
    path('<uuid:org_id>/apps/bundles/upload/', AppBundleGrantView.as_view(), name='organization-apps-bundles-upload'),
    path('<uuid:org_id>/apps/bundles/review/', AppBundleReviewView.as_view(), name='organization-apps-bundles-review'),
    path('<uuid:org_id>/apps/<uuid:installation_id>/', AppInstallationDetailView.as_view(), name='organization-app'),
    path('<uuid:org_id>/apps/<uuid:installation_id>/audit/', AppAuditListView.as_view(), name='organization-app-audit'),
    path(
        '<uuid:org_id>/apps/<uuid:installation_id>/audit/export/',
        AppAuditExportView.as_view(),
        name='organization-app-audit-export',
    ),
    path('<uuid:org_id>/apps/sources/<uuid:app_id>/', AppSourceListView.as_view(), name='organization-app-sources'),
    path(
        '<uuid:org_id>/apps/sources/<uuid:app_id>/<uuid:source_id>/restore/',
        AppSourceRestoreView.as_view(),
        name='organization-app-source-restore',
    ),
    path(
        '<uuid:org_id>/apps/sources/<uuid:app_id>/<uuid:source_id>/download/',
        AppSourceDownloadView.as_view(),
        name='organization-app-source-download',
    ),
]
