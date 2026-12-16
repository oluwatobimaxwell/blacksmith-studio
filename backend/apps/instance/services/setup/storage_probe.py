"""`StorageProbe`: the file storage step's test. Writes a file, reads it back
through a signed link as a browser would, deletes it, and checks the bucket
lets the app's address upload, setting our CORS rule when it does not."""

from __future__ import annotations

import json
import logging
import uuid

import requests
from django.core.files.base import ContentFile

from apps.uploads.services import Bucket
from apps.uploads.services.upload_cors_rule import UploadCorsRule
from utils.instance import InstanceValues
from utils.storages.instance_s3_storage import InstanceS3Storage

from apps.instance.services.checks.check_finding import CheckFinding

logger = logging.getLogger(__name__)

PROBE_BODY = b'Blacksmith Studio storage check'


class StorageProbe:
    def __init__(self, storage: InstanceS3Storage | None = None) -> None:
        self._storage = storage or InstanceS3Storage()

    def run(self) -> CheckFinding:
        from botocore.exceptions import BotoCoreError, ClientError

        name = f'setup-check/{uuid.uuid4().hex}.txt'
        try:
            saved = self._storage.save(name, ContentFile(PROBE_BODY))
            try:
                read = requests.get(self._storage.url(saved), timeout=10)
            finally:
                self._storage.delete(saved)
        except (BotoCoreError, ClientError, OSError):
            logger.warning('storage check: the bucket refused a file', exc_info=True)
            return CheckFinding.failed(
                'The bucket did not take a file.',
                'Check the endpoint, region, bucket name and keys, and that the keys may write to the bucket.',
            )
        if read.status_code != 200 or read.content != PROBE_BODY:
            return CheckFinding.failed(
                f'A file was saved, but its signed link answered {read.status_code}.',
                'Check the endpoint is the API root without the bucket name, and the region is the bucket\'s.',
            )
        return self._cors()

    def _cors(self) -> CheckFinding:
        from botocore.exceptions import BotoCoreError, ClientError

        origin = InstanceValues.address('TEAM_APP_URL')
        bucket = Bucket(self._storage)
        if bucket.lets_upload_from(origin):
            return CheckFinding.passed('Files can be saved, read back and uploaded from the app.')
        try:
            bucket.allow_uploads_from([origin])
        except (BotoCoreError, ClientError):
            logger.info('storage check: the bucket would not take a CORS rule', exc_info=True)
        if bucket.lets_upload_from(origin):
            return CheckFinding.passed(f'Files can be saved and read back, and the bucket now takes uploads from {origin}.')
        rule = json.dumps([UploadCorsRule.for_origins([origin])], indent=2)
        return CheckFinding.failed(
            f'The bucket works, but does not let {origin} upload to it.',
            f"Add this CORS rule in the bucket's settings:\n{rule}",
        )
