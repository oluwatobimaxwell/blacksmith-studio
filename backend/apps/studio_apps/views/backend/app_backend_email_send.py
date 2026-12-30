"""`POST /api/apps/backend/email/send/`: an app's own backend emailing any address with Studio's mail, as no one."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema

from apps.studio_apps.services.app_email_sender import AppEmailSender
from apps.studio_apps.views.app_email_send_mixin import AppEmailSendMixin
from apps.studio_apps.views.backend.app_backend_view import AppBackendView

__all__ = ['AppBackendEmailSendView']


@extend_schema(exclude=True)
class AppBackendEmailSendView(AppEmailSendMixin, AppBackendView):
    """For mail no one's request started, such as a reminder on a timer."""

    def sender(self) -> AppEmailSender:
        return AppEmailSender(self.installation)
