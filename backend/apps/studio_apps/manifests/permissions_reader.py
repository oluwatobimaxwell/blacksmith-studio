"""`PermissionsReader`: checking the permissions a manifest asks for, saying what to fix in the developer's words."""

from __future__ import annotations

from typing import Any, ClassVar

from apps.studio_apps.exceptions import AppRefused
from apps.studio_apps.manifests.app_permission import AppPermission
from apps.studio_apps.models.enums.data_area import DataArea

__all__ = ['PermissionsReader']


class PermissionsReader:
    """`permissions` is optional, with a `required` and an `optional` list, each of a `scope` (`tickets:read`) and the
    `reason` the app needs it. A scope is asked for once, in one list."""

    LISTS: ClassVar[tuple[str, ...]] = ('required', 'optional')
    LONGEST_REASON: ClassVar[int] = 200

    def read(self, permissions: Any) -> None:
        if permissions is None:
            return
        if not isinstance(permissions, dict) or set(permissions) - set(self.LISTS):
            raise AppRefused('The manifest\'s "permissions" may hold only a "required" and an "optional" list.')
        asked: set[str] = set()
        for name in self.LISTS:
            entries = permissions.get(name) or []
            if not isinstance(entries, list):
                raise AppRefused(f'"permissions.{name}" must be a list.')
            for entry in entries:
                asked.add(self._entry(name, entry, asked))

    def _entry(self, name: str, entry: Any, asked: set[str]) -> str:
        scope = entry.get('scope') if isinstance(entry, dict) else None
        if not isinstance(scope, str) or not self._is_scope(scope):
            raise AppRefused(f'Each of "permissions.{name}" needs a "scope" such as "tickets:read". {self._known()}')
        if scope in asked:
            raise AppRefused(f'"{scope}" is asked for twice. Ask for it once, as required or as optional.')
        reason = entry.get('reason')
        if not isinstance(reason, str) or not reason.strip() or len(reason) > self.LONGEST_REASON:
            raise AppRefused(
                f'"{scope}" needs a "reason" of at most {self.LONGEST_REASON} characters, saying why the app needs it.'
            )
        return scope

    @staticmethod
    def _is_scope(scope: str) -> bool:
        area, access = AppPermission.split(scope)
        return area in DataArea.values and access in AppPermission.accesses_of(area)

    @staticmethod
    def _known() -> str:
        """Each area with what it may be asked for, those asked the same way together."""
        by_accesses: dict[tuple[str, ...], list[str]] = {}
        for area in DataArea.values:
            by_accesses.setdefault(AppPermission.accesses_of(area), []).append(area)
        said = [
            f'{", ".join(areas)} with {" or ".join(f'"{access}"' for access in accesses)}'
            for accesses, areas in by_accesses.items()
        ]
        return f'The areas are {"; ".join(said)}.'
