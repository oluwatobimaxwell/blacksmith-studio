"""An outside app's own origin, `<origin label>.<apps domain>`: its screen files and the icon Studio keeps for it."""

from django.urls import path

from apps.studio_apps.sources.app_icon_keeper import AppIconKeeper
from apps.studio_apps.views import AppIconFileView, AppScreenFileView

urlpatterns = [
    # Before the screens': no version is named so.
    path(f'{AppIconKeeper.PREFIX}/<str:name>', AppIconFileView.as_view(), name='app-icon-file'),
    path('<str:version>/<path:path>', AppScreenFileView.as_view(), name='app-screen-file'),
]
