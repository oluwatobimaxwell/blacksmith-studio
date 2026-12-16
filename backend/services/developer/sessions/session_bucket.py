"""`SessionBucket` — signed access to session transcripts in the bucket."""

from __future__ import annotations

from typing import Any

from django.core.files.storage import default_storage

from utils.instance import InstanceValues

__all__ = ['SessionBucket']

#: Longer than a run may take, short enough that a leaked one soon dies.
GRANT_SECONDS = 2 * 60 * 60


class SessionBucket:
    """Through the storage's own client, so the endpoint, region and
    credentials are the ones every `FileField` already uses. What leaves here
    is a URL for one object and one verb; the credential never does."""

    def __init__(self, storage: Any = None) -> None:
        self._storage = storage or default_storage

    @staticmethod
    def configured() -> bool:
        return bool(InstanceValues.get('AWS_STORAGE_BUCKET_NAME'))

    def read_url(self, key: str) -> str:
        return self._signed('get_object', key)

    def write_url(self, key: str) -> str:
        return self._signed('put_object', key)

    def _signed(self, verb: str, key: str) -> str:
        return self._storage.connection.meta.client.generate_presigned_url(
            verb, Params={'Bucket': self._storage.bucket_name, 'Key': key}, ExpiresIn=GRANT_SECONDS,
        )
