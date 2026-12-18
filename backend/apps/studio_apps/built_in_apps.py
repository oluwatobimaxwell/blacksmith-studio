"""`BuiltInApps` — the apps that ship with Studio, by key: its tabs, and its artifact types."""

from __future__ import annotations

from apps.projects.artifacts import ArtifactTypes

__all__ = ['BuiltInApps']


class BuiltInApps:
    """The tabs are listed here as the frontend's manifests list them; each artifact type names its own app."""

    TABS: tuple[str, ...] = (
        'studio.tickets',
        'studio.artifacts',
        'studio.code',
        'studio.changes',
        'studio.test-cases',
        'studio.reviews',
        'studio.security',
        'studio.previews',
        'studio.infrastructures',
        'studio.go-live',
    )

    @classmethod
    def keys(cls) -> list[str]:
        return [*cls.TABS, *ArtifactTypes.apps()]
