"""`AppCaller` — an app calling Studio's API, as its token names it, with what it may reach."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any

from apps.studio_apps.grants import AppGrant
from apps.studio_apps.models import AppInstallation, DataAccess, DataArea

__all__ = ['AppCaller']


@dataclass(frozen=True)
class AppCaller:
    installation: AppInstallation
    #: The person it acts for: it never does more than they could.
    user: Any
    #: The one project it works in, which the app is on for and the person can reach.
    project: Any
    read_only: bool
    #: The token itself, which an app's own backend is given to call Studio's API as the person.
    token: str

    def refusal(self, area: str, access: str) -> str | None:
        """Why it may not reach the area so, or none when it may."""
        refusal = AppGrant.refusal(self.installation.granted, area, access)
        if refusal:
            return refusal
        if self.read_only and access != DataAccess.READ:
            return f'This token only reads: ask for one that may {access} {DataArea(area).label.lower()}.'
        return None
