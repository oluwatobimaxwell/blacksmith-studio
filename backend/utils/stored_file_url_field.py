"""`StoredFileUrlField` — a stored file's address, for a serializer."""

from __future__ import annotations

from typing import Any

from rest_framework import serializers

__all__ = ['StoredFileUrlField']


class StoredFileUrlField(serializers.CharField):
    """The file's URL from its storage, made absolute against the request
    when there is one; '' when there is no file. Takes a stored file, or the
    key of one in the default storage. Read only."""

    def __init__(self, **kwargs: Any) -> None:
        super().__init__(read_only=True, **kwargs)

    def to_representation(self, file: Any) -> str:
        if not file:
            return ''
        from django.core.files.storage import default_storage

        url = default_storage.url(file) if isinstance(file, str) else file.url
        request = self.context.get('request')
        return request.build_absolute_uri(url) if request is not None else url
