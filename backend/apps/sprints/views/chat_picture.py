"""A picture sent in a chat, for the model's provider: by its signed link, the picture itself.

Its bytes, not a redirect to the bucket: the provider is known to fetch from here, and not known to follow a redirect.
The same picture is fetched on every turn, so it may be kept: what is at a link never changes.
"""

from __future__ import annotations

from django.http import Http404, HttpRequest, HttpResponse
from django.views import View

from apps.sprints.services.chats.chat_picture_links import ChatPictureLinks
from apps.sprints.services.chats.chat_picture_reader import ChatPictureReader

__all__ = ['ChatPictureView']


class ChatPictureView(View):
    http_method_names = ('get',)
    KEPT_SECONDS = 365 * 24 * 60 * 60

    def get(self, request: HttpRequest, token: str) -> HttpResponse:
        attachment = ChatPictureLinks.find(token)
        if attachment is None:
            raise Http404
        picture = ChatPictureReader.read(attachment)
        answer = HttpResponse(picture.content, content_type=picture.content_type)
        answer['Cache-Control'] = f'private, max-age={self.KEPT_SECONDS}, immutable'
        return answer
