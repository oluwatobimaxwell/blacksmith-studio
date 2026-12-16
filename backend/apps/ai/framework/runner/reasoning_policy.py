"""`ReasoningPolicy` — whether a turn's model calls reason first.

Reasoning is most of what a reply costs in time: measured on DeepSeek
V4, a short answer spent thirteen seconds thinking and a fifth of a
second writing. Most turns are "what's next?" or "thanks", and do not
need it. Some do, and those are known before the first call, from
what is already in hand, so deciding costs no call of its own:

- the thread exists for careful work (planning in the sprint studio,
  a kickoff, a growth review, a walkthrough, onboarding),
- the message is heavy (an attachment, a code block, a long text), or
- the agent was changing things on its last turn here, so the work it
  started is still under way.

Short small talk ("thanks", "ok, will do") answers straight away. The
rest, a remark that could be a hard question or not, goes to the
configured `ReasoningDecider` (a quick model by default, about a second), so "is a UUID key
slower than an integer, and by how much?" gets thought through while
"can we move standup to 10?" does not. If that check can't answer, the
turn answers straight away, as it did before the check existed. Which
decider runs is the `REASONING_DECIDER` setting, so another technology
can replace the quick model without touching this policy.

Decided once per turn, never mid-loop: a turn that answered without
reasoning cannot start reasoning partway through its tool calls.
"""

from __future__ import annotations

from typing import TYPE_CHECKING

from apps.ai.models import ConversationKind, Message, MessageRole
from apps.ai.utils import text_from_blocks

if TYPE_CHECKING:
    from apps.ai.models import AgentRun, Conversation
    from apps.ai.services.reasoning_decider import ReasoningDecider
    from apps.ai.framework.models.usage import TokenLedger
    from apps.ai.framework.tool import Tool

CAREFUL_KINDS = frozenset({
    ConversationKind.KICKOFF,
    ConversationKind.GROWTH_REVIEW,
    ConversationKind.WALKTHROUGH,
    ConversationKind.ONBOARDING,
})

#: Past this, a message is a brief or a paste rather than a remark.
LONG_MESSAGE_CHARS = 1500

#: Up to this many words with no question in them is small talk.
SMALL_TALK_WORDS = 4


class ReasoningPolicy:
    def __init__(
        self,
        conversation: 'Conversation',
        run: 'AgentRun',
        tools: list['Tool'],
        *,
        decider: 'ReasoningDecider | None' = None,
        ledger: 'TokenLedger | None' = None,
    ) -> None:
        from apps.ai.services.reasoning_decider import reasoning_decider

        self._conversation = conversation
        self._run = run
        self._writes = {tool.name for tool in tools if tool.is_write}
        self._decider = decider or reasoning_decider(ledger=ledger)

    def for_turn(self, message: Message) -> bool:
        if (
            self._conversation.kind in CAREFUL_KINDS
            or self._is_heavy(message)
            or self._was_changing_things(message)
        ):
            return True
        text = text_from_blocks(message.content_blocks)
        if self._is_small_talk(text):
            return False
        return bool(self._decider.should_reason(text, scope=self._scope(message)))

    @staticmethod
    def _is_heavy(message: Message) -> bool:
        text = text_from_blocks(message.content_blocks)
        return len(text) > LONG_MESSAGE_CHARS or '```' in text or message.attachments.exists()

    @staticmethod
    def _is_small_talk(text: str) -> bool:
        return '?' not in text and len(text.split()) <= SMALL_TALK_WORDS

    def _scope(self, message: Message):
        from apps.ai.framework.models.usage_scope import UsageScope

        return UsageScope(
            user=message.sender_user,
            project=self._conversation.project,
            conversation=self._conversation,
            agent_run=self._run,
            message=message,
        )

    def _was_changing_things(self, message: Message) -> bool:
        """Whether this run's previous turn called a tool that writes."""
        previous_turn = (
            self._conversation.messages
            .filter(sender_user__isnull=False, created_at__lt=message.created_at)
            .order_by('-created_at')
            .values_list('created_at', flat=True)
            .first()
        )
        steps = Message.objects.filter(
            produced_by_run=self._run, role=MessageRole.ASSISTANT, created_at__lt=message.created_at,
        )
        if previous_turn is not None:
            steps = steps.filter(created_at__gt=previous_turn)
        return any(
            block.get('type') == 'tool_use' and block.get('name') in self._writes
            for blocks in steps.values_list('content_blocks', flat=True)
            for block in blocks or []
        )
