from __future__ import annotations

from collections.abc import Callable

from apps.organizations.services.invite_wording.invite_wording import InviteWording

__all__ = ['InviteWordings']


class InviteWordings:
    """Chooses an invite's wording: a product's own, where it has one for that invite, else Studio's."""

    _product: list[Callable[[object], InviteWording | None]] = []

    @classmethod
    def register(cls, wording: Callable[[object], InviteWording | None]) -> None:
        cls._product.append(wording)

    @classmethod
    def of(cls, enrollment) -> InviteWording:
        for wording in cls._product:
            found = wording(enrollment)
            if found is not None:
                return found
        return cls._plain(enrollment)

    @staticmethod
    def _plain(enrollment) -> InviteWording:
        org = enrollment.organization
        project = enrollment.invited_to_project
        if project is None:
            return InviteWording(subject=f"You're invited to join {org.name} on Blacksmith", context={'project_name': ''})
        return InviteWording(
            subject=f"You're invited to work on {project.name} at {org.name}", context={'project_name': project.name},
        )
