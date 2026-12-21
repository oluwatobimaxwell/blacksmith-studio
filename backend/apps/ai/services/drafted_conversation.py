"""`DraftedConversation` — a conversation the studio showed as a draft, with the id it gave it, before its first
message made it: found again when that message is sent twice."""

from __future__ import annotations

from typing import TYPE_CHECKING
from uuid import UUID

from apps.ai.models import Conversation, ConversationParticipant, ParticipantRole
from apps.ai.services.exceptions import ConversationAccessDenied

if TYPE_CHECKING:
    from apps.users.models import CustomUser

__all__ = ['DraftedConversation']


class DraftedConversation:
    @staticmethod
    def made_already(conversation_id: UUID, user: CustomUser, kind: str, project_id: str | None) -> Conversation | None:
        """The person's conversation of this id when it is made already, so a retry makes no second one; None when no
        conversation has it. Refused when the id is anyone else's, or another kind's or project's."""
        made = Conversation.objects.filter(pk=conversation_id).first()
        if made is None:
            return None
        is_owner = ConversationParticipant.objects.filter(
            conversation=made, user=user, role_in_convo=ParticipantRole.OWNER,
        ).exists()
        if not is_owner or made.kind != kind or str(made.project_id or '') != str(project_id or ''):
            raise ConversationAccessDenied('This chat could not be started. Start a new one.')
        return made
