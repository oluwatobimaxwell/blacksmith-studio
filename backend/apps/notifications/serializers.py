"""DRF surfaces for `apps.notifications`."""

from __future__ import annotations

from rest_framework import serializers

from apps.notifications.enums import NotificationCategory
from apps.notifications.models import NotificationReceipt
from apps.notifications.utils.links import repair_action_url


class NotificationCountsSerializer(serializers.Serializer):
    """Response shape for `GET /api/notifications/counts/`. Flat
    envelope of boolean / count fields any UI surface binds to —
    sidebar badges today, top-bar bell tomorrow. Adding a new count
    means a new field here, a new composer on
    `NotificationCountsService`, and one new wire on the consumer."""

    has_active_sprint = serializers.BooleanField()
    active_sprints = serializers.IntegerField(min_value=0)
    upcoming_sprints = serializers.IntegerField(min_value=0)
    upcoming_meetings = serializers.IntegerField(min_value=0)
    unread_channels = serializers.IntegerField(min_value=0)
    unread_docs = serializers.IntegerField(min_value=0)
    unread_dms = serializers.IntegerField(min_value=0)
    open_notes = serializers.IntegerField(min_value=0)


class NotificationReceiptSerializer(serializers.ModelSerializer):
    """One row in the in-app inbox. The shape is intentionally narrow
    — title / body / action_url are pre-rendered, so the FE doesn't
    have to look up the handler class."""

    is_read = serializers.SerializerMethodField()
    action_url = serializers.SerializerMethodField()

    class Meta:
        model = NotificationReceipt
        fields = [
            'id',
            'event_kind',
            'title',
            'body',
            'action_url',
            'is_read',
            'read_at',
            'created_at',
        ]
        read_only_fields = fields

    def get_is_read(self, obj: NotificationReceipt) -> bool:
        return obj.read_at is not None

    def get_action_url(self, obj: NotificationReceipt) -> str:
        return repair_action_url(obj.action_url, obj.context)


class NotificationPreferenceSerializer(serializers.Serializer):
    """One row per category, surfaced as a flat list. Defaults to
    `email_enabled=True` when the row doesn't exist yet — matches
    the opt-out behavior in `NotificationPreference.email_enabled_for`."""

    category = serializers.ChoiceField(choices=NotificationCategory.choices)
    email_enabled = serializers.BooleanField()


class NotificationPreferenceUpdateSerializer(serializers.Serializer):
    """Body for `PUT /api/notifications/preferences/`. Atomic — the
    caller sends the full list of categories they want to set; the
    server upserts each row."""

    preferences = NotificationPreferenceSerializer(many=True)
