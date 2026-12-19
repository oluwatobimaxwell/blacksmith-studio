"""`AppChatCall`: the kinds of chat an app's screens may write a message into, for the person to send."""

from django.db import models

__all__ = ['AppChatCall']


class AppChatCall(models.TextChoices):
    CHAT = 'chat', 'Plain chats'
    SESSION = 'session', 'Code chats'
