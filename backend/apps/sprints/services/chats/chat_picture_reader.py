"""`ChatPictureReader` — a chat picture as the model's provider takes it.

Read from the bucket in one go: streamed in small pieces, a screenshot took minutes and the provider gave up. Made
smaller when it is bigger than the provider looks at, which also keeps it under the provider's size limit.
"""

from __future__ import annotations

from apps.sprints.models import TaskMessageAttachment
from utils.pictures import Picture, PictureShrinker

__all__ = ['ChatPictureReader']


class ChatPictureReader:
    #: The provider scales a longer side down to 1568, and takes at most 5 MB.
    SHRINKER = PictureShrinker(longest_side=1568, most_bytes=5 * 1024 * 1024)

    @classmethod
    def read(cls, attachment: TaskMessageAttachment) -> Picture:
        with attachment.file.open('rb') as file:
            content = file.read()
        return cls.SHRINKER.shrink(Picture(content, attachment.content_type))
