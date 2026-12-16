"""S3 storage that follows the bucket the instance was given.

The bucket, endpoint, region and keys are read through `InstanceValues`
each time a connection is needed, so a bucket saved in the setup wizard is
used without a restart. With nothing saved, they are the environment's, as
`S3Storage` would read them.
"""

from __future__ import annotations

import threading

from utils.instance import InstanceValues

from utils.storages.stable_url_s3_storage import StableUrlS3Storage

__all__ = ['InstanceS3Storage']


class InstanceS3Storage(StableUrlS3Storage):
    #: Storage attribute → the instance setting that holds it.
    FIELDS = {
        'bucket_name': 'AWS_STORAGE_BUCKET_NAME',
        'endpoint_url': 'AWS_S3_ENDPOINT_URL',
        'region_name': 'AWS_S3_REGION_NAME',
        'access_key': 'AWS_ACCESS_KEY_ID',
        'secret_key': 'AWS_SECRET_ACCESS_KEY',
    }

    def __init__(self, **settings) -> None:
        self._followed: dict[str, str] | None = None
        super().__init__(**settings)

    @property
    def connection(self):
        self._follow_instance()
        return super().connection

    @property
    def bucket(self):
        self._follow_instance()
        return super().bucket

    def url(self, name, parameters=None, expire=None, http_method=None):
        self._follow_instance()
        return super().url(name, parameters, expire, http_method)

    def _follow_instance(self) -> None:
        """Takes up the instance's bucket when it changed, dropping the
        connections made for the old one."""
        values = InstanceValues.get_many(self.FIELDS.values())
        if values == self._followed:
            return
        for attribute, name in self.FIELDS.items():
            setattr(self, attribute, values[name] or None)
        self._bucket = None
        self._connections = threading.local()
        self._unsigned_connections = threading.local()
        self._followed = values
