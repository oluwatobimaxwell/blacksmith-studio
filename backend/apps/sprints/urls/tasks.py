from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.sprints.views import ActiveRunsView, ProjectSandboxesView, SandboxFreeView, TaskViewSet

router = DefaultRouter()
router.register('', TaskViewSet, basename='task')

urlpatterns = [
    # Ahead of the router: its detail route matches a single segment,
    # so this cannot collide — but a project-scoped read has no
    # business depending on that to resolve.
    path(
        'projects/<uuid:project_id>/active-runs',
        ActiveRunsView.as_view(),
        name='task-active-runs',
    ),
    path('projects/<uuid:project_id>/sandboxes', ProjectSandboxesView.as_view(), name='task-project-sandboxes'),
    path(
        'projects/<uuid:project_id>/sandboxes/<uuid:sandbox_id>/free',
        SandboxFreeView.as_view(),
        name='task-project-sandbox-free',
    ),
    path('', include(router.urls)),
]
