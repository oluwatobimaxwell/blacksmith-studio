from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.sprints.views.sprint_studio import ProjectDraftsView

from apps.projects.views import (
    ArtifactThreadViewSet,
    ProjectDocumentViewSet,
    ProjectNoteViewSet,
    ProjectTemplateViewSet,
    ProjectBriefingRefreshView,
    ProjectBriefingView,
    ProjectTestEnvironmentView,
    ProjectViewSet,
)

router = DefaultRouter()
router.register('', ProjectViewSet, basename='project')

documents_router = DefaultRouter()
documents_router.register(
    '', ProjectDocumentViewSet, basename='project-document',
)

threads_router = DefaultRouter()
threads_router.register('', ArtifactThreadViewSet, basename='artifact-thread')

notes_router = DefaultRouter()
notes_router.register('', ProjectNoteViewSet, basename='project-note')

templates_router = DefaultRouter()
templates_router.register(
    '', ProjectTemplateViewSet, basename='project-template',
)

# `documents/` + `notes/` + `templates/` are listed first so they
# take precedence over the `<project_id>/` retrieve pattern. Project
# ids are UUIDs, so the literal path segments can never collide with
# a real id.
urlpatterns = [
    path('documents/<uuid:document_id>/threads/', include(threads_router.urls)),
    path('documents/', include(documents_router.urls)),
    path('notes/', include(notes_router.urls)),
    path('templates/', include(templates_router.urls)),
    path('<uuid:project_id>/sprint-studio/', ProjectDraftsView.as_view(), name='project-sprint-studio'),
    path('<uuid:project_id>/briefing/', ProjectBriefingView.as_view(), name='project-briefing'),
    path('<uuid:project_id>/briefing/refresh/', ProjectBriefingRefreshView.as_view(), name='project-briefing-refresh'),
    path('<uuid:project_id>/test-environment/', ProjectTestEnvironmentView.as_view(), name='project-test-environment'),
    path('', include(router.urls)),
]
