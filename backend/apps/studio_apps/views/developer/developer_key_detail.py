"""`DELETE /api/apps/developer/keys/<id>/`: the person revoking one of their CLI keys."""

from __future__ import annotations

from rest_framework.generics import DestroyAPIView

from apps.studio_apps.views.developer.own_developer_keys import OwnDeveloperKeys

__all__ = ['DeveloperKeyDetailView']


class DeveloperKeyDetailView(OwnDeveloperKeys, DestroyAPIView):
    pass
