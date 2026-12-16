from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.comments.views import CommentViewSet


router = DefaultRouter()
router.register('', CommentViewSet, basename='comment')

urlpatterns = [
    path(
        '<str:subject_type>/<uuid:subject_id>/',
        include(router.urls),
    ),
]
