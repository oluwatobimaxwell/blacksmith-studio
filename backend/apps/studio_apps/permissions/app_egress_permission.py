"""`AppEgressPermission` — a call from the apps' egress proxy, with the key it shares with Studio."""

from __future__ import annotations

import hmac

from django.conf import settings
from rest_framework.permissions import BasePermission

__all__ = ['AppEgressPermission']


class AppEgressPermission(BasePermission):
    HEADER = 'X-Egress-Key'

    def has_permission(self, request, view) -> bool:
        key = settings.APP_EGRESS_KEY
        return bool(key) and hmac.compare_digest(request.headers.get(self.HEADER, ''), key)
