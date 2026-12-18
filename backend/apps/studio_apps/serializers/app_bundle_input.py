"""`AppBundleInputSerializer` — the uploaded bundle to take into the workspace, with what the admin approved."""

from __future__ import annotations

from rest_framework import serializers

from apps.studio_apps.models import ProjectSelection
from apps.studio_apps.serializers.app_bundle_upload import AppBundleUploadSerializer

__all__ = ['AppBundleInputSerializer']


class AppBundleInputSerializer(AppBundleUploadSerializer):
    #: The optional permissions granted; the required ones always are.
    optional = serializers.ListField(child=serializers.CharField(), required=False, default=list)
    #: Which projects it is on for; left out, a new app is on for all and an updated one keeps its own.
    project_selection = serializers.ChoiceField(choices=ProjectSelection.choices, required=False, allow_null=True)
    projects = serializers.ListField(child=serializers.UUIDField(), required=False, default=list)
