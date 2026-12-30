"""`POST /api/apps/<date>/email/send/`: an app emailing any address with Studio's mail, as the person using it."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.views import APIView

from apps.studio_apps.models import AppAuditAction
from apps.studio_apps.services.app_email_sender import AppEmailSender
from apps.studio_apps.views.api.app_api_view import AppApiView
from apps.studio_apps.views.app_email_send_mixin import AppEmailSendMixin

__all__ = ['AppEmailSendView']


@extend_schema(exclude=True)
class AppEmailSendView(AppApiView, AppEmailSendMixin, APIView):
    audit_action = AppAuditAction.EMAIL_SENT

    def sender(self) -> AppEmailSender:
        return AppEmailSender(self.caller.installation, sent_by=self.caller.user)

    def audit_details(self, request, response) -> dict[str, int]:
        """How many it was sent to, never to whom or what."""
        if response.status_code != 200:
            return {}
        return {'recipients': len(response.data['emails'])}
