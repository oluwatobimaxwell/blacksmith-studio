"""`AppGrant` — the scopes a workspace gives an app: all it requires, and the optional ones the admin chose."""

from __future__ import annotations

from collections.abc import Iterable

from apps.studio_apps.exceptions import AppRefused
from apps.studio_apps.manifests.app_permission import AppPermission
from apps.studio_apps.manifests.manifest import Manifest
from apps.studio_apps.models.enums.data_area import DataArea

__all__ = ['AppGrant']


class AppGrant:
    @staticmethod
    def chosen(manifest: Manifest, optional: Iterable[str]) -> list[str]:
        picked = set(optional)
        unknown = picked - manifest.optional
        if unknown:
            raise AppRefused(
                f'{manifest.name} does not ask for {", ".join(sorted(unknown))} as an optional permission.'
            )
        return sorted(manifest.required | picked)

    @classmethod
    def refusal(cls, granted: Iterable[str], area: str, access: str) -> str | None:
        """Why these scopes do not reach the area so, or none when they do."""
        if cls.allows(granted, area, access):
            return None
        scope, named = AppPermission.scope_of(area, access), DataArea(area).label.lower()
        return (
            f'This app was not given "{scope}": it may not {access} {named} here. Ask for it under "permissions" in '
            f"the app's manifest: a dev install gets it when `blacksmith-apps dev` starts again, an installed app "
            f'once a workspace admin approves the update.'
        )

    @staticmethod
    def allows(granted: Iterable[str], area: str, access: str) -> bool:
        """Whether the scopes reach this far into an area: `change` includes `read`."""
        return not set(granted).isdisjoint(AppPermission.covering(area, access))
