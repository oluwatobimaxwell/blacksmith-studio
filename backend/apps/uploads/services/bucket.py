"""`Bucket` — the one place that talks to the bucket for uploads."""

from __future__ import annotations

from dataclasses import dataclass
from typing import ClassVar
from urllib.parse import urlparse

import requests
from django.core.files.storage import default_storage

from utils.instance import InstanceValues

from apps.uploads.services.upload_cors_rule import UploadCorsRule

__all__ = ['Bucket', 'StoredObject', 'media_type']

#: How long a signed PUT stays good.
PUT_SECONDS = 5 * 60


def media_type(content_type: str) -> str:
    """The type alone, without parameters: a bucket may add `; charset=…`
    to what was sent, and that is the same file."""
    return (content_type or '').split(';', 1)[0].strip().lower()


@dataclass(frozen=True)
class StoredObject:
    size: int
    content_type: str


class Bucket:
    """Signing a PUT, reading what arrived, and removing it. Through the
    storage's own client, so the endpoint, region and credentials are the
    ones every `FileField` already uses."""

    #: Each storage setup's link hosts, kept for the process.
    _HOSTS: ClassVar[dict[tuple, frozenset[str]]] = {}

    def __init__(self, storage=None) -> None:
        self._storage = storage or default_storage

    @staticmethod
    def configured() -> bool:
        return bool(InstanceValues.get('AWS_STORAGE_BUCKET_NAME'))

    def put_url(self, key: str, *, content_type: str, size: int) -> str:
        """A URL a browser may PUT exactly this type and size to, once."""
        return self._client().generate_presigned_url(
            'put_object',
            Params={
                'Bucket': self._storage.bucket_name,
                'Key': key,
                'ContentType': content_type,
                'ContentLength': size,
            },
            ExpiresIn=PUT_SECONDS,
        )

    def get_url(self, key: str, *, download_as: str = '') -> str:
        """A URL a browser may read `key` from for a while: the storage's own signed link, the same one each time
        while it lasts, so the browser keeps its copy. With `download_as`, the browser saves it under that name."""
        if not download_as:
            return self._storage.url(key)
        return self._storage.url(
            key, parameters={'ResponseContentDisposition': f'attachment; filename="{download_as}"'}
        )

    def hosts(self) -> frozenset[str]:
        """The hosts its signed links point to, for putting and for reading: learnt by signing a link of each, which
        asks the bucket nothing, once per storage setup."""
        setup = tuple(getattr(self._storage, name, None) for name in ('bucket_name', 'endpoint_url', 'custom_domain'))
        if setup not in self._HOSTS:
            links = (self.put_url('_', content_type='application/octet-stream', size=1), self.get_url('_'))
            self._HOSTS[setup] = frozenset(host for host in (urlparse(link).hostname for link in links) if host)
        return self._HOSTS[setup]

    def lets_upload_from(self, origin: str) -> bool:
        """Whether a browser on `origin` may PUT to a signed link, asked as the browser asks: some storage, such as
        Supabase's, allows every origin and keeps no CORS rules to read."""
        url = self.put_url('setup-check/cors.txt', content_type='text/plain', size=1)
        try:
            answer = requests.options(
                url,
                timeout=10,
                headers={
                    'Origin': origin,
                    'Access-Control-Request-Method': 'PUT',
                    'Access-Control-Request-Headers': 'content-type',
                },
            )
        except requests.RequestException:
            return False
        allowed = answer.headers.get('Access-Control-Allow-Origin', '')
        methods = answer.headers.get('Access-Control-Allow-Methods', '').upper()
        return answer.ok and allowed in (origin, '*') and 'PUT' in methods

    def allow_uploads_from(self, origins: list[str]) -> None:
        """Set our CORS rule for `origins`, keeping the bucket's other rules. Raises `ClientError` when the storage
        will not take rules."""
        from botocore.exceptions import ClientError

        bucket = self._storage.bucket_name
        try:
            rules = self._client().get_bucket_cors(Bucket=bucket).get('CORSRules', [])
        except ClientError:
            rules = []
        rules = [rule for rule in rules if rule.get('ID') != UploadCorsRule.ID]
        rules.append(UploadCorsRule.for_origins(origins))
        self._client().put_bucket_cors(Bucket=bucket, CORSConfiguration={'CORSRules': rules})

    def head(self, key: str) -> StoredObject | None:
        """What is at `key`, or None when nothing is."""
        from botocore.exceptions import ClientError

        try:
            found = self._client().head_object(Bucket=self._storage.bucket_name, Key=key)
        except ClientError:
            return None
        return StoredObject(
            size=int(found.get('ContentLength') or 0), content_type=media_type(found.get('ContentType') or '')
        )

    def put_text(self, key: str, text: str, *, content_type: str) -> int:
        """Writes `text` at `key` from the server, for a file whose bytes are made here rather than uploaded; the
        size written."""
        return self.put_bytes(key, text.encode('utf-8'), content_type=content_type)

    def put_bytes(self, key: str, body: bytes, *, content_type: str) -> int:
        """Writes `body` at `key` from the server, as `put_text` does for text; the size written."""
        self._client().put_object(Bucket=self._storage.bucket_name, Key=key, Body=body, ContentType=content_type)
        return len(body)

    def read_text(self, key: str) -> str:
        return self.read_bytes(key).decode('utf-8')

    def read_bytes(self, key: str) -> bytes:
        found = self._client().get_object(Bucket=self._storage.bucket_name, Key=key)
        return found['Body'].read()

    def delete(self, key: str) -> None:
        self._storage.delete(key)

    def _client(self):
        return self._storage.connection.meta.client
