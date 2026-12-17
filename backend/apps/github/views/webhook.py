from __future__ import annotations

import json
import logging

from django.conf import settings
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_exempt
from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from utils.instance import InstanceValues

from apps.github.services.signature import SignatureError, SignatureVerifier
from apps.github.services.webhook_dispatch import WebhookDispatcher

__all__ = ['GithubWebhookView']

logger = logging.getLogger('apps.github.webhook')


@method_decorator(csrf_exempt, name='dispatch')
class GithubWebhookView(APIView):
    authentication_classes = []
    permission_classes = []

    @extend_schema(request=None, responses={202: None})
    def post(self, request: Request) -> Response:
        secret = InstanceValues.get('GITHUB_WEBHOOK_SECRET')
        header = request.META.get('HTTP_X_HUB_SIGNATURE_256')
        raw_body = request.body

        if secret:
            try:
                SignatureVerifier(secret).verify(raw_body, header)
            except SignatureError as exc:
                logger.warning('webhook signature rejected: %s', exc)
                return Response(
                    {'detail': SignatureError.DETAIL},
                    status=status.HTTP_401_UNAUTHORIZED,
                )
        elif not settings.DEBUG:
            logger.error('GITHUB_WEBHOOK_SECRET not configured in non-debug env')
            return Response(status=status.HTTP_503_SERVICE_UNAVAILABLE)
        else:
            logger.warning('accepting unsigned webhook (DEBUG, no secret set)')

        try:
            payload = json.loads(raw_body.decode('utf-8'))
        except (ValueError, UnicodeDecodeError):
            return Response(
                {'detail': 'Body is not valid JSON.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        event = request.META.get('HTTP_X_GITHUB_EVENT', '')
        delivery_id = request.META.get('HTTP_X_GITHUB_DELIVERY', '')
        if not delivery_id:
            return Response(
                {'detail': 'Missing X-GitHub-Delivery header.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        WebhookDispatcher().handle(event, payload)
        return Response(status=status.HTTP_202_ACCEPTED)
