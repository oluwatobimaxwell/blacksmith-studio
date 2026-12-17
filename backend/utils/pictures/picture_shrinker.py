"""`PictureShrinker` — a picture no bigger than a longest side and a number of bytes: kept as it is when it fits, made
smaller when it does not, and saved as a JPEG when even that is too many bytes."""

from __future__ import annotations

import io

from PIL import Image

from utils.pictures.picture import Picture

__all__ = ['PictureShrinker']


class PictureShrinker:
    KEPT_FORMATS = frozenset({'PNG', 'JPEG', 'WEBP'})
    FALLBACK_FORMAT = 'PNG'
    COMPACT_FORMAT = 'JPEG'

    def __init__(self, *, longest_side: int, most_bytes: int) -> None:
        self.longest_side = longest_side
        self.most_bytes = most_bytes

    def shrink(self, picture: Picture) -> Picture:
        image = Image.open(io.BytesIO(picture.content))
        if self._fits(image, picture.content):
            return picture
        picture_format = image.format if image.format in self.KEPT_FORMATS else self.FALLBACK_FORMAT
        image.thumbnail((self.longest_side, self.longest_side))
        smaller = self._saved(image, picture_format)
        if len(smaller.content) > self.most_bytes:
            smaller = self._saved(image.convert('RGB'), self.COMPACT_FORMAT)
        return smaller

    def _fits(self, image: Image.Image, content: bytes) -> bool:
        return max(image.size) <= self.longest_side and len(content) <= self.most_bytes

    @staticmethod
    def _saved(image: Image.Image, picture_format: str) -> Picture:
        out = io.BytesIO()
        image.save(out, format=picture_format)
        return Picture(out.getvalue(), Image.MIME[picture_format])
