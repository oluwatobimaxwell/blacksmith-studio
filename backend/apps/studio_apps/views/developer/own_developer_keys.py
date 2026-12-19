"""`OwnDeveloperKeys` — the keys a view of the person's CLI keys reaches: their own, never anyone else's."""

from __future__ import annotations

from apps.studio_apps.models import DeveloperKey
from apps.studio_apps.serializers.developer import DeveloperKeySerializer
from apps.studio_apps.services.developer_keys import DeveloperKeys

__all__ = ['OwnDeveloperKeys']


class OwnDeveloperKeys:
    serializer_class = DeveloperKeySerializer

    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False):
            return DeveloperKey.objects.none()
        return DeveloperKeys().of_user(self.request.user)
