from django.urls import path

from apps.sprints.views.task_document import SprintTaskDocumentView, TaskDocumentDetailView

urlpatterns = [
    path('sprints/<uuid:sprint_id>/', SprintTaskDocumentView.as_view(), name='task-document-sprint'),
    path('<uuid:task_id>/', TaskDocumentDetailView.as_view(), name='task-document-detail'),
]
