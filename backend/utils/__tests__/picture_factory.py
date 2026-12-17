"""`PictureFactory` — real pictures for tests, made in memory."""

from __future__ import annotations

import io

from PIL import Image

__all__ = ['PictureFactory']


class PictureFactory:
    COLOUR = (20, 120, 60, 255)

    @classmethod
    def png(cls, width: int, height: int) -> bytes:
        out = io.BytesIO()
        Image.new('RGBA', (width, height), cls.COLOUR).save(out, format='PNG')
        return out.getvalue()

    @staticmethod
    def size_of(content: bytes) -> tuple[int, int]:
        return Image.open(io.BytesIO(content)).size
