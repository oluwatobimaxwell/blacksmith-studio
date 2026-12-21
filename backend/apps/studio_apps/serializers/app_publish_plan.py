"""`AppPublishPlanSerializer`: what publishing an app built in Studio would publish, and the last publish."""

from __future__ import annotations

from rest_framework import serializers

from apps.studio_apps.serializers.app_publish import AppPublishSerializer

__all__ = ['AppPublishPlanSerializer']


class AppPublishPlanSerializer(serializers.Serializer):
    #: What the latest save's manifest.json says; '' when it says nothing readable.
    saved = serializers.CharField()
    #: The newest version published; '' for none yet.
    published = serializers.CharField()
    #: The version to offer: the saved one when it is new, else the patch after the published one.
    suggested = serializers.CharField()
    #: Whether the person may press Publish: an owner or admin, with a save to publish.
    can_publish = serializers.BooleanField()
    latest = AppPublishSerializer(allow_null=True)
