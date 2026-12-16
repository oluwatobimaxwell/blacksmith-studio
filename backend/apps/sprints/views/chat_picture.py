"""A picture sent in a chat, for the model's provider: by its signed link, the picture itself.

Its bytes, not a redirect to the bucket: the provider is known to fetch from here, and not known to follow a redirect.
The same picture is fetched on every turn, so it may be kept: what is at a link never changes.
"""

from __future__ import annotations

from django.http import FileResponse, Http404, HttpRequest
from django.views.decorators.http import require_GET

from apps.sprints.services.chats.chat_picture_links import ChatPictureLinks

__all__ = ['chat_picture']

KEPT_SECONDS = 365 * 24 * 60 * 60


@require_GET
def chat_picture(request: HttpRequest, token: str) -> FileResponse:
    attachment = ChatPictureLinks.find(token)
    if attachment is None:
        raise Http404
    answer = FileResponse(attachment.file.open('rb'), content_type=attachment.content_type)
    answer['Cache-Control'] = f'private, max-age={KEPT_SECONDS}, immutable'
    return answer
