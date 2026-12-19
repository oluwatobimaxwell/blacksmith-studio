"""`GET /api/apps/developer/keys/`: the person's CLI keys, newest first."""

from __future__ import annotations

from rest_framework.generics import ListAPIView

from apps.studio_apps.views.developer.own_developer_keys import OwnDeveloperKeys

__all__ = ['DeveloperKeyListView']


class DeveloperKeyListView(OwnDeveloperKeys, ListAPIView):
    pass
