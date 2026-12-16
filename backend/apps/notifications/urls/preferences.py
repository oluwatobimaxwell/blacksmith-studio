from django.urls import path

from apps.notifications.views import NotificationPreferenceView

urlpatterns = [
    path(
        'preferences/', NotificationPreferenceView.as_view(),
        name='preferences',
    ),
]
