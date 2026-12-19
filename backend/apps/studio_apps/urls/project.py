"""Mounted under `/api/projects/`: the outside apps on for a project."""

from django.urls import path

from apps.studio_apps.views import ProjectAppListView

urlpatterns = [
    path('<uuid:project_id>/apps/', ProjectAppListView.as_view(), name='project-apps'),
]
