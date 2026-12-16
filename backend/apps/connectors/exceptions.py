"""What a connector's services refuse with."""

from __future__ import annotations

from rest_framework import status
from rest_framework.exceptions import APIException

__all__ = ['ConnectorRefused']


class ConnectorRefused(APIException):
    """A connector cannot be added, changed or reached; the message is written for the person who asked. Raised
    through a view, it is the 400 the page shows in its own words."""

    status_code = status.HTTP_400_BAD_REQUEST
    default_code = 'connector_refused'

    def __str__(self) -> str:
        return str(self.detail)
