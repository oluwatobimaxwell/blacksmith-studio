"""`ReviewedPermissionSerializer` — a permission on the review before adding: whether it is granted now, and whether
this version asks for it newly."""

from __future__ import annotations

from rest_framework import serializers

from apps.studio_apps.serializers.app_permission import AppPermissionSerializer

__all__ = ['ReviewedPermissionSerializer']


class ReviewedPermissionSerializer(AppPermissionSerializer):
    is_granted = serializers.SerializerMethodField()
    is_new = serializers.SerializerMethodField()

    def get_is_granted(self, obj) -> bool:
        return obj.scope in self.context['review'].granted

    def get_is_new(self, obj) -> bool:
        return self.context['review'].is_new(obj.scope)
