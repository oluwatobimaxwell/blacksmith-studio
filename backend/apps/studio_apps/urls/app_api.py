"""Mounted under `/api/apps/`: Studio's API for apps, under each dated version Studio supports."""

from django.urls import include, path

from apps.studio_apps.manifests import ManifestReader
from apps.studio_apps.views.app_email_unsubscribe import AppEmailUnsubscribeView
from apps.studio_apps.views.egress import AppEgressCheckView
from apps.studio_apps.views.api import (
    AppAiMessagesView,
    AppEmailSendView,
    AppArtifactDetailView,
    AppArtifactListView,
    AppServerView,
    AppSprintListView,
    AppTicketDetailView,
    AppTicketListView,
    AppToolCallView,
)

_dated = [
    path('tickets/', AppTicketListView.as_view(), name='app-api-tickets'),
    path('tickets/<uuid:pk>/', AppTicketDetailView.as_view(), name='app-api-ticket'),
    path('sprints/', AppSprintListView.as_view(), name='app-api-sprints'),
    path('artifacts/', AppArtifactListView.as_view(), name='app-api-artifacts'),
    path('artifacts/<uuid:pk>/', AppArtifactDetailView.as_view(), name='app-api-artifact'),
    path('server/<path:path>', AppServerView.as_view(), name='app-api-server'),
    path('tools/call/', AppToolCallView.as_view(), name='app-api-tool-call'),
    path('ai/messages/', AppAiMessagesView.as_view(), name='app-api-ai-messages'),
    path('email/send/', AppEmailSendView.as_view(), name='app-api-email-send'),
]

urlpatterns = [
    path('backend/', include('apps.studio_apps.urls.backend')),
    path('developer/', include('apps.studio_apps.urls.developer')),
    path('egress/check/', AppEgressCheckView.as_view(), name='app-egress-check'),
    path('email/unsubscribe/<str:token>/', AppEmailUnsubscribeView.as_view(), name='app-email-unsubscribe'),
] + [path(f'{studio_api}/', include(_dated), {'studio_api': studio_api}) for studio_api in ManifestReader.STUDIO_APIS]
