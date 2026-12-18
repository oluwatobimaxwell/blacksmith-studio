"""`BackendUnavailable` — an app's hosted backend could not answer a screen's call."""

from __future__ import annotations

from rest_framework.exceptions import APIException

__all__ = ['BackendUnavailable']


class BackendUnavailable(APIException):
    status_code = 503
    default_detail = "This app's backend is not running yet. Try again in a moment."
