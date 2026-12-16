"""`StoredFileUrlField` — a stored file's address, for a serializer."""

from __future__ import annotations

from typing import Any

from rest_framework import serializers

__all__ = ['StoredFileUrlField']


class StoredFileUrlField(serializers.CharField):
    """The file's URL from its storage, made absolute against the request
    when there is one; '' when there is no file. Read only."""

    def __init__(self, **kwargs: Any) -> None:
        super().__init__(read_only=True, **kwargs)

    def to_representation(self, file: Any) -> str:
        if not file:
            return ''
        request = self.context.get('request')
        return request.build_absolute_uri(file.url) if request is not None else file.url
