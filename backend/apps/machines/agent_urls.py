"""What a machine's agent reaches before it is connected, mounted at `/api/machines/`."""

from django.urls import path

from apps.machines.views import InstallScriptView, MachineJoinView

urlpatterns = [
    path('install.sh', InstallScriptView.as_view(), name='machines-install-script'),
    path('join/', MachineJoinView.as_view(), name='machines-join'),
]
