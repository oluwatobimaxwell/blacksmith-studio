from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.sprints.views import ActiveRunsView, TaskViewSet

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
    path('', include(router.urls)),
]
