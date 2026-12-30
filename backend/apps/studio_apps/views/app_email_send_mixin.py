"""`AppEmailSendMixin` — sending an app's email: read the ask, send it as the view's sender, answer each address."""

from __future__ import annotations

from typing import ClassVar

from rest_framework.response import Response

from apps.studio_apps.models import DataAccess, DataArea
from apps.studio_apps.serializers.api import AppEmailSendSerializer, AppSentEmailSerializer
from apps.studio_apps.services.app_email_sender import AppEmailSender

__all__ = ['AppEmailSendMixin']


class AppEmailSendMixin:
    """Needs `email:send`, which the view's permission checks. Past the day's caps it is 429 (`Retry-After`)."""

    data_area: ClassVar[str] = DataArea.EMAIL
    data_access: ClassVar[str] = DataAccess.SEND

    def sender(self) -> AppEmailSender:
        raise NotImplementedError

    def post(self, request, **kwargs) -> Response:
        asked = AppEmailSendSerializer(data=request.data)
        asked.is_valid(raise_exception=True)
        emails = self.sender().send(**asked.validated_data)
        return Response({'emails': AppSentEmailSerializer(emails, many=True).data})
