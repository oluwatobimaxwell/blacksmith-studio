"""Where the browser goes to sign in to a connector's service."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['ConnectorSignInLinkSerializer']


class ConnectorSignInLinkSerializer(serializers.Serializer):
    authorize_url = serializers.CharField(help_text="The service's sign-in page, to send the browser to.")
