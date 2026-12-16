"""Mounted under `/api/connectors/`: coming back from a connector's sign-in."""

from django.urls import path

from apps.connectors.views import ConnectorSignInFinishView

urlpatterns = [
    path('sign-in/finish/', ConnectorSignInFinishView.as_view(), name='connector-sign-in-finish'),
]
