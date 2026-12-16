"""Mounted under `/api/projects/`: which of its workspace's connectors a project uses."""

from django.urls import path

from apps.connectors.views import ProjectConnectorAccountView, ProjectConnectorDetailView, ProjectConnectorListView

urlpatterns = [
    path('<uuid:project_id>/connectors/', ProjectConnectorListView.as_view(), name='project-connectors'),
    path('<uuid:project_id>/connectors/<uuid:connector_id>/', ProjectConnectorDetailView.as_view(), name='project-connector'),
    path('<uuid:project_id>/connectors/<uuid:connector_id>/account/', ProjectConnectorAccountView.as_view(), name='project-connector-account'),
]
