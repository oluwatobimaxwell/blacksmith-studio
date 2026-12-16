from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.notifications.views import NotificationReceiptViewSet

router = DefaultRouter()
router.register(
    r'receipts', NotificationReceiptViewSet, basename='receipts',
)

urlpatterns = [
    path('', include(router.urls)),
]
