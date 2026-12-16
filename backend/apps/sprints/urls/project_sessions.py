from rest_framework.routers import SimpleRouter

from apps.sprints.views.project_session import ProjectSessionViewSet

router = SimpleRouter()
router.register('', ProjectSessionViewSet, basename='project-session')

urlpatterns = router.urls
