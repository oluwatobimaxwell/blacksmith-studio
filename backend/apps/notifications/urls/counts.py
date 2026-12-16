from django.urls import path

from apps.notifications.views import NotificationCountsView

urlpatterns = [
    path('counts/', NotificationCountsView.as_view(), name='counts'),
]
