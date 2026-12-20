"""`ChatDevKeys` — the developer key Studio holds for a code chat, so `blacksmith-apps dev` runs in its sandbox for the
apps it works on: the chat's owner's, opening a dev connection for those apps and nothing else, gone with the chat."""

from __future__ import annotations

from typing import TYPE_CHECKING

from django.db import transaction

from apps.studio_apps.models import DeveloperKey
from apps.studio_apps.services.developer_keys import DeveloperKeys

if TYPE_CHECKING:
    from apps.sprints.models import ProjectSession

__all__ = ['ChatDevKeys']


class ChatDevKeys:
    @staticmethod
    def issue(session: ProjectSession) -> str:
        """A new key for the chat, whole, to keep in its sandbox, in place of any it had before: both or neither."""
        with transaction.atomic():
            ChatDevKeys.revoke(session)
            _, shown = DeveloperKeys().issue(
                user=session.user, organization=session.project.organization, name=f'Chat {session.pk}', session=session
            )
        return shown

    @staticmethod
    def serves(session: ProjectSession, app_id: str) -> bool:
        """Whether a chat's `dev` may serve the app with this manifest id: the chat is not deleted and works on it."""
        return session.deleted_at is None and session.apps.filter(key=app_id).exists()

    @staticmethod
    def revoke(session: ProjectSession) -> None:
        DeveloperKey.objects.filter(session=session).delete()
