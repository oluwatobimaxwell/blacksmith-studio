"""An outside app's own origin, `<origin label>.<apps domain>`: its screen files and nothing else."""

from django.urls import path

from apps.studio_apps.views import AppScreenFileView

urlpatterns = [
    path('<str:version>/<path:path>', AppScreenFileView.as_view(), name='app-screen-file'),
]
