"""Mounted under `/api/projects/`: a project's Security center."""

from django.urls import path

from apps.security.views import (
    SecurityFindingsMuteView, SecurityFindingsView, SecurityFixTicketsView, SecurityOverviewView, SecurityScansView, SecuritySettingsView,
)

urlpatterns = [
    path('<uuid:project_id>/security/', SecurityOverviewView.as_view(), name='project-security'),
    path('<uuid:project_id>/security/findings/', SecurityFindingsView.as_view(), name='project-security-findings'),
    path('<uuid:project_id>/security/findings/mute/', SecurityFindingsMuteView.as_view(), name='project-security-findings-mute'),
    path('<uuid:project_id>/security/fix-tickets/', SecurityFixTicketsView.as_view(), name='project-security-fix-tickets'),
    path('<uuid:project_id>/security/scans/', SecurityScansView.as_view(), name='project-security-scans'),
    path('<uuid:project_id>/security/settings/', SecuritySettingsView.as_view(), name='project-security-settings'),
]
