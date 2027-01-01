"""`ReviewAskOutcome` — how asking the reviewer in a ticket's chat went (`ReviewInChat.ask`)."""

from django.db import models

__all__ = ['ReviewAskOutcome']


class ReviewAskOutcome(models.TextChoices):
    #: The reviewer was asked, or its turn is already in the chat.
    ASKED = 'asked', 'Asked'
    #: Another agent's turn is under way there: ask again once it ends.
    BUSY = 'busy', 'Busy'
    #: No chat to ask it in, or the chat refused the turn.
    NOWHERE = 'nowhere', 'Nowhere'
