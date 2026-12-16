"""Admin registrations — importing the submodules triggers @admin.register."""

from .agent_run import AgentRunAdmin
from .conversation import ConversationAdmin, ConversationParticipantAdmin
from .message import MessageAdmin

__all__ = [
    'AgentRunAdmin',
    'ConversationAdmin',
    'ConversationParticipantAdmin',
    'MessageAdmin',
]
