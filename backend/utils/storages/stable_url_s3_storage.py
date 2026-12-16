"""S3 storage whose signed links stay the same while they are valid."""

from __future__ import annotations

import hashlib

from django.core.cache import cache
from storages.backends.s3 import S3Storage

__all__ = ['StableUrlS3Storage']


class StableUrlS3Storage(S3Storage):
    """A signed link carries the moment it was signed, so signing afresh on
    every read gave the same file a new address each time: a page that
    refetched its data downloaded every avatar again and showed it loading.
    One link is handed out per file until shortly before it expires, so
    the browser keeps its copy."""

    #: A link is replaced this long before it stops working, so nobody is
    #: handed one about to expire.
    REFRESH_BEFORE_SECONDS = 600

    def url(self, name, parameters=None, expire=None, http_method=None):
        life = expire or self.querystring_expire
        keep_for = life - self.REFRESH_BEFORE_SECONDS
        if parameters or http_method or not self.querystring_auth or keep_for <= 0:
            return super().url(name, parameters, expire, http_method)
        key = 'signed-url:' + hashlib.sha256(f'{self.bucket_name}:{name}:{life}'.encode()).hexdigest()
        url = cache.get(key)
        if url is None:
            url = super().url(name, expire=life)
            cache.set(key, url, keep_for)
        return url
