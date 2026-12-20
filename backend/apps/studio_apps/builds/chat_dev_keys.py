"""`ChatDevKeys` — the developer key Studio holds for a code chat, so `blacksmith-apps dev` runs in its sandbox for the
apps it works on: the chat's owner's, opening a dev connection for those apps and nothing else, gone with the chat."""

from __future__ import annotations

from typing import TYPE_CHECKING

from apps.studio_apps.models import DeveloperKey
from apps.studio_apps.services.developer_keys import DeveloperKeys

if TYPE_CHECKING:
    from apps.sprints.models import ProjectSession

__all__ = ['ChatDevKeys']


class ChatDevKeys:
    @staticmethod
    def issue(session: ProjectSession) -> str:
        """A new key for the chat, whole, to keep in its sandbox: any it had before revoked, as a sandbox keeps one."""
        ChatDevKeys.revoke(session)
        key, shown = DeveloperKeys().issue(
            user=session.user, organization=session.project.organization, name=f'Chat {session.pk}'
        )
        key.session = session
        key.save(update_fields=['session', 'updated_at'])
        return shown

    @staticmethod
    def revoke(session: ProjectSession) -> None:
        DeveloperKey.objects.filter(session=session).delete()
