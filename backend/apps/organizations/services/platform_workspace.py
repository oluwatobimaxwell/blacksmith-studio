"""`PlatformWorkspace` — Blacksmith Experience's own workspace, where the AI work we give away is held and recorded."""

from __future__ import annotations

from apps.organizations.models import Organization

__all__ = ['PlatformWorkspace']


class PlatformWorkspace:
    @staticmethod
    def get() -> Organization:
        """The one platform workspace, made by migration `0025_platform_workspace`."""
        return Organization.objects.get(is_platform=True)
