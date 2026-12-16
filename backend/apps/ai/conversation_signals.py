"""What a product built on Studio can do when a conversation moves."""

from django.dispatch import Signal

__all__ = ['conversation_started', 'message_arriving']

#: Sent with `conversation` and `user`, once its people and agents are in it, before it is committed.
conversation_started = Signal()

#: Sent with `conversation`, `user` and `ledger`, before someone's message to an agent is saved.
message_arriving = Signal()
