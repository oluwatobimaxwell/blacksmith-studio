from django.urls import path

from apps.sprints.views.sprint_studio import DraftCommitView, StudioSprintView

urlpatterns = [
    path('<uuid:sprint_id>/', StudioSprintView.as_view(), name='sprint-studio-sprint'),
    path('<uuid:sprint_id>/commit/', DraftCommitView.as_view(), name='sprint-studio-commit'),
]
