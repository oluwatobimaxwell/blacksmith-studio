"""The signed-in developer's studio settings, per workspace — `/api/studio-settings/<org_id>/`."""

from django.urls import path

from apps.users.views.studio_settings import StudioSettingsView

urlpatterns = [
    path('<uuid:org_id>/', StudioSettingsView.as_view(), name='studio-settings'),
]
