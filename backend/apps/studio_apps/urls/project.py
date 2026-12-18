"""Mounted under `/api/projects/`: the outside apps on for a project, and tokens for their screens."""

from django.urls import path

from apps.studio_apps.views import AppTokenView, ProjectAppListView

urlpatterns = [
    path('<uuid:project_id>/apps/', ProjectAppListView.as_view(), name='project-apps'),
    path('<uuid:project_id>/apps/<uuid:installation_id>/token/', AppTokenView.as_view(), name='project-app-token'),
]
