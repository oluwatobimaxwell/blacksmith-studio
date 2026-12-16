"""`ConversationAuthority` — who may act on a thread as a whole.

Archiving a channel and clearing its history are the same kind of act:
deciding the fate of a shared room rather than taking part in it. They
resolve through one capability so the two answers can't drift, and
through one module so the endpoint that enforces the rule and the
serializer that advertises it are reading the same code.

A DM is not a room anyone governs — it belongs to the people in it, so
either side may clear it, for both of them.
"""

from __future__ import annotations

from typing import TYPE_CHECKING, Any

from utils.capabilities import Capabilities
from utils.capabilities.result import CapabilityResult

from apps.ai.models import Conversation, ConversationKind, ConversationParticipant

if TYPE_CHECKING:
    from apps.users.models import CustomUser

#: Payload keys the client reads, and the capability behind each. Two
#: keys, one policy: the buttons are separate affordances, so they get
#: separate answers even while the rule is shared.
CONVERSATION_CAPABILITIES: dict[str, str] = {
    'can_archive': 'can_manage_conversation',
    'can_clear': 'can_manage_conversation',
}


class ConversationAuthority:
    def __init__(self, capabilities: Capabilities | None = None) -> None:
        self._capabilities = capabilities
        # Keyed by project: one instance serves every row of a
        # conversations list, so a single slot would hand row 2
        # row 1's answer.
        self._channel_results: dict[Any, CapabilityResult] = {}

    def may_read(
        self, *, user: 'CustomUser', conversation: Conversation,
    ) -> CapabilityResult:
        """Who may read a thread back.

        Taking part in it is the ordinary answer, and for every kind
        but one it is the only answer.

        A walkthrough is the exception. It is the apprentice accounting
        for work they shipped, and on a team project that account is
        the most useful thing their instructor gets — more than the PR,
        which shows what was written but not what was understood. So it
        is readable by anyone with `can_view_project`, which is the
        capability that already means "owner, admin or instructor, but
        read-only".

        Read only. Nothing here widens who may post: an instructor
        reading a walkthrough is not a participant in it, and a
        conversation somebody can join uninvited is a different and
        worse thing than one they can read.
        """
        if self.is_participant(user=user, conversation=conversation):
            return CapabilityResult.allow()
        if conversation.kind != ConversationKind.WALKTHROUGH:
            return CapabilityResult.deny('This conversation is not yours.')
        if conversation.project_id is None:
            return CapabilityResult.deny('This conversation is not yours.')
        # Through `_caps` rather than a fresh orchestrator: its cache
        # is what stops a list of walkthroughs re-asking the same
        # question once per row.
        return self._caps(user).check(
            'can_view_project', project=conversation.project,
        )

    def may_clear(
        self, *, user: 'CustomUser', conversation: Conversation,
    ) -> CapabilityResult:
        """Channels are governed; a DM is simply shared between its
        participants."""
        if conversation.kind == ConversationKind.CHANNEL:
            return self._channel_authority(user=user, conversation=conversation)
        if self.is_participant(user=user, conversation=conversation):
            return CapabilityResult.allow()
        return CapabilityResult.deny('This conversation is not yours.')

    def may_archive(
        self, *, user: 'CustomUser', conversation: Conversation,
    ) -> CapabilityResult:
        if conversation.kind != ConversationKind.CHANNEL:
            return CapabilityResult.deny('Only a channel can be archived.')
        return self._channel_authority(user=user, conversation=conversation)

    def payload(
        self, *, user: 'CustomUser | None', conversation: Conversation,
    ) -> dict[str, dict[str, bool | str]]:
        """`{can_archive, can_clear}` for this viewer, in the shape the
        client reads off every capability-bearing resource.

        Derived from one table so the keys are named once — a third
        affordance added to `CONVERSATION_CAPABILITIES` and forgotten
        here is exactly the drift this module exists to prevent."""
        if user is None or not getattr(user, 'is_authenticated', False):
            return {
                key: CapabilityResult.deny('You must be signed in.').to_dict()
                for key in CONVERSATION_CAPABILITIES
            }
        answers = {
            'can_archive': self.may_archive,
            'can_clear': self.may_clear,
        }
        return {
            key: answers[key](user=user, conversation=conversation).to_dict()
            for key in CONVERSATION_CAPABILITIES
        }

    @staticmethod
    def is_participant(
        *, user: 'CustomUser', conversation: Conversation,
    ) -> bool:
        # Serialized for every row of the conversations list, which
        # already prefetches participants to render them. Reuse that
        # rather than issuing a query per row.
        prefetched = getattr(conversation, '_prefetched_objects_cache', {})
        if 'participants' in prefetched:
            return any(
                p.user_id == user.pk
                for p in conversation.participants.all()
            )
        return ConversationParticipant.objects.filter(
            conversation=conversation, user=user,
        ).exists()

    def _channel_authority(
        self, *, user: 'CustomUser', conversation: Conversation,
    ) -> CapabilityResult:
        project = conversation.project
        if project is None:
            # A workspace-wide channel has no project to own, so there
            # is no owner and no overseeing org to appeal to.
            return CapabilityResult.deny(
                'This channel has no project, so nobody owns it.',
            )
        # Both payload keys resolve through here, and
        # `Capabilities.check` re-evaluates on every call even when its
        # own lookup cache hits — so remember the verdict per project.
        cached = self._channel_results.get(project.pk)
        if cached is None:
            cached = self._caps(user).check(
                'can_manage_conversation', project=project,
            )
            self._channel_results[project.pk] = cached
        return cached

    def _caps(self, user: 'CustomUser') -> Capabilities:
        # Hand one in when serializing a list — its request-scoped
        # cache is what stops every row re-asking the same question.
        if self._capabilities is None:
            self._capabilities = Capabilities.for_user(user)
        return self._capabilities
