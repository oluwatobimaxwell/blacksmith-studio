"""`AppRefusalView` — an apps view whose refusals are the person's to fix: each answers 400 with its sentence."""

from __future__ import annotations

from rest_framework.exceptions import ValidationError
from rest_framework.views import APIView

from apps.studio_apps.exceptions import AppRefused

__all__ = ['AppRefusalView']


class AppRefusalView(APIView):
    def handle_exception(self, exc):
        if isinstance(exc, AppRefused):
            exc = ValidationError({'detail': exc.said})
        return super().handle_exception(exc)
