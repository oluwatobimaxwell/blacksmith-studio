"""`HealthView` — whether this process can serve: it answers, and reaches its database.

For the orchestrator's healthcheck, not for people: it names nothing about
the deployment, and it is outside `api/` so no authentication runs first.
"""

from __future__ import annotations

import logging

from django.db import connection
from django.http import HttpRequest, JsonResponse
from django.views import View

__all__ = ['HealthView']

logger = logging.getLogger(__name__)


class HealthView(View):
    def get(self, request: HttpRequest) -> JsonResponse:
        try:
            with connection.cursor() as cursor:
                cursor.execute('SELECT 1')
        except Exception:
            logger.exception('health: the database is unreachable')
            return JsonResponse({'ok': False}, status=503)
        return JsonResponse({'ok': True})
