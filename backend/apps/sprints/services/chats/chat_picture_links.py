"""`ChatPictureLinks` — a picture sent in a chat, by a link the model's provider fetches it from.

The picture goes to the model as a link, not as its bytes. The link stays in the conversation and is fetched again on
every turn, for as long as the chat lasts, so it never expires: it is signed, and served by us from the bucket. A
storage link would expire, and the chat would fail on every turn after it.
"""

from __future__ import annotations

from urllib.parse import urlsplit

from django.conf import settings
from django.core.signing import BadSignature, Signer
from django.urls import reverse

from apps.sprints.models import TaskMessageAttachment

__all__ = ['ChatPictureLinks']

#: What the model takes as a picture.
PICTURE_TYPES = frozenset({'image/png', 'image/jpeg', 'image/gif', 'image/webp'})
LOCAL_HOSTS = frozenset({'localhost', '127.0.0.1'})


class ChatPictureLinks:
    _signer = Signer(salt='sprints.chat-picture')

    @classmethod
    def link(cls, attachment: TaskMessageAttachment) -> str:
        """Its link, or '' when it is not a picture the model takes, or the model's provider could not fetch it: then
        the agent opens the file it was saved as instead."""
        if attachment.content_type not in PICTURE_TYPES or not cls._reachable():
            return ''
        token = cls._signer.sign(str(attachment.pk))
        return settings.CHAT_PICTURE_URL + reverse('chat-picture', kwargs={'token': token})

    @classmethod
    def find(cls, token: str) -> TaskMessageAttachment | None:
        try:
            attachment_id = cls._signer.unsign(token)
        except BadSignature:
            return None
        return TaskMessageAttachment.objects.filter(pk=attachment_id, content_type__in=PICTURE_TYPES).first()

    @staticmethod
    def _reachable() -> bool:
        """Whether our address is one the internet reaches: not a laptop's, as in local development. A link the
        provider cannot fetch fails the turn, and every turn after it."""
        host = urlsplit(settings.CHAT_PICTURE_URL).hostname or ''
        return '.' in host and host not in LOCAL_HOSTS and not host.endswith('.internal')
