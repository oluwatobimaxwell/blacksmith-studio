"""Guided-tour progress — `/api/tours/`.

Its own module rather than an action on `AuthViewSet`: this is not
about who you are, and a tour is read by every app that mounts the
provider, not only the one that signs you in.
"""

from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.users.views import TourProgressViewSet

router = DefaultRouter()
router.register('', TourProgressViewSet, basename='tours')

urlpatterns = [
    path('', include(router.urls)),
]
