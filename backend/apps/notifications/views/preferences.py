"""`NotificationPreferenceView` — per-user, per-category email
toggle. Categories that have no row default to enabled (opt-out
model) — `get` synthesizes the full list so the FE always sees five
rows."""

from __future__ import annotations

from django.db import transaction
from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.notifications.enums import (
    NON_TOGGLEABLE_CATEGORIES,
    TOGGLEABLE_CATEGORIES,
)
from apps.notifications.models import NotificationPreference
from apps.notifications.serializers import (
    NotificationPreferenceSerializer,
    NotificationPreferenceUpdateSerializer,
)


class NotificationPreferenceView(APIView):
    """`GET` returns one entry per toggleable category (5 today).
    Non-toggleable categories (account/billing/academy) are kept off
    the wire — those events ship regardless of preference. `PUT`
    upserts only the categories the body declares and silently drops
    any non-toggleable category sent by a misbehaving client."""

    permission_classes = [IsAuthenticated]

    @extend_schema(responses={200: NotificationPreferenceSerializer(many=True)})
    def get(self, request: Request) -> Response:
        existing = {
            row.category: row.email_enabled
            for row in NotificationPreference.objects.filter(user=request.user)
        }
        out = [
            {
                'category': cat,
                'email_enabled': existing.get(cat, True),
            }
            for cat in TOGGLEABLE_CATEGORIES
        ]
        return Response(out)

    @extend_schema(
        request=NotificationPreferenceUpdateSerializer,
        responses={200: NotificationPreferenceSerializer(many=True)},
    )
    def put(self, request: Request) -> Response:
        inp = NotificationPreferenceUpdateSerializer(data=request.data)
        inp.is_valid(raise_exception=True)
        wanted = {
            entry['category']: entry['email_enabled']
            for entry in inp.validated_data['preferences']
            # Defense-in-depth: even if a client posts an account /
            # billing / academy toggle, drop it. The serializer's
            # choices enum will already reject most cases.
            if entry['category'] not in NON_TOGGLEABLE_CATEGORIES
        }
        with transaction.atomic():
            for category, enabled in wanted.items():
                NotificationPreference.objects.update_or_create(
                    user=request.user, category=category,
                    defaults={'email_enabled': enabled},
                )
        return self.get(request)
