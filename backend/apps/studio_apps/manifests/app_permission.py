"""`AppPermission` — one permission a manifest asks for, with the reason it gives."""

from __future__ import annotations

from dataclasses import dataclass

from apps.studio_apps.models.enums.data_access import DataAccess
from apps.studio_apps.models.enums.data_area import DataArea

__all__ = ['AppPermission']


@dataclass(frozen=True)
class AppPermission:
    area: str
    access: str
    #: Why the app needs it, as the admin reads it before approving.
    reason: str
    #: Whether the admin may leave it out.
    is_optional: bool

    @property
    def label(self) -> str:
        """As an admin reads it: "Read tickets", "Read and change artifacts", "Send email"."""
        return f'{DataAccess(self.access).label} {DataArea(self.area).label.lower()}'

    @property
    def scope(self) -> str:
        """As a manifest and a grant write it: `tickets:read`."""
        return self.scope_of(self.area, self.access)

    @staticmethod
    def scope_of(area: str, access: str) -> str:
        return f'{area}:{access}'

    @staticmethod
    def split(scope: str) -> tuple[str, str]:
        """A scope's area and access: `tickets:read` is `('tickets', 'read')`."""
        area, _, access = scope.partition(':')
        return area, access

    @staticmethod
    def accesses_of(area: str) -> tuple[str, ...]:
        """What an area may be asked for: `read` or `change`, but email, which is only sent."""
        if area == DataArea.EMAIL:
            return (DataAccess.SEND,)
        return (DataAccess.READ, DataAccess.CHANGE)

    @classmethod
    def covering(cls, area: str, access: str) -> tuple[str, ...]:
        """The scopes, any one of which allows this: `change` includes `read`."""
        if access == DataAccess.READ:
            return (cls.scope_of(area, DataAccess.READ), cls.scope_of(area, DataAccess.CHANGE))
        return (cls.scope_of(area, access),)
