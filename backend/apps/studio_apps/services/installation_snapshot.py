"""`InstallationSnapshot`: an installation as it stood before a change, to tell what the change did."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any

from apps.studio_apps.models import AppInstallation

__all__ = ['InstallationSnapshot']


@dataclass(frozen=True)
class InstallationSnapshot:
    status: str | None
    version: str | None
    granted: tuple[str, ...]
    projects: dict[str, Any]

    @classmethod
    def of(cls, installation: AppInstallation | None) -> InstallationSnapshot:
        """An empty one for an app not installed yet."""
        if installation is None:
            return cls(status=None, version=None, granted=(), projects={})
        return cls(
            status=installation.status,
            version=installation.version.version,
            granted=tuple(sorted(installation.granted)),
            projects=cls.projects_of(installation),
        )

    @staticmethod
    def projects_of(installation: AppInstallation) -> dict[str, Any]:
        return {
            'project_selection': installation.project_selection,
            'projects': sorted(str(pk) for pk in installation.project_links.values_list('project_id', flat=True)),
        }
