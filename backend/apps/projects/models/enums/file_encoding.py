"""`FileEncoding` — how a file's contents travel as text: as they are, or as base64 for an image's bytes."""

from __future__ import annotations

import base64
import binascii

from django.db import models

__all__ = ['FileEncoding']


class FileEncoding(models.TextChoices):
    UTF8 = 'utf-8', 'UTF-8'
    BASE64 = 'base64', 'Base64'

    def bytes_of(self, content: str) -> bytes:
        """The file's bytes; ValueError for base64 that does not decode."""
        if self is FileEncoding.UTF8:
            return content.encode('utf-8')
        try:
            return base64.b64decode(content, validate=True)
        except binascii.Error as error:
            raise ValueError('The file is not base64.') from error
