"""`InstanceS3Storage`: the bucket the setup wizard saved, without a restart."""

from __future__ import annotations

from django.test import TestCase, override_settings

from utils.instance import InstanceValues
from utils.storages.instance_s3_storage import InstanceS3Storage

STORAGE_NAMES = tuple(InstanceS3Storage.FIELDS.values())


@override_settings(
    AWS_STORAGE_BUCKET_NAME='env-bucket', AWS_S3_ENDPOINT_URL='', AWS_S3_REGION_NAME='',
    AWS_ACCESS_KEY_ID='env-key', AWS_SECRET_ACCESS_KEY='env-secret',
)
class InstanceS3StorageTests(TestCase):
    def test_should_use_the_settings_with_nothing_saved(self) -> None:
        storage = InstanceS3Storage()
        storage.connection
        self.assertEqual((storage.bucket_name, storage.access_key), ('env-bucket', 'env-key'))

    def test_should_take_up_a_saved_bucket_without_a_restart(self) -> None:
        storage = InstanceS3Storage()
        first = storage.connection
        InstanceValues.save({
            'AWS_STORAGE_BUCKET_NAME': 'saved-bucket', 'AWS_S3_ENDPOINT_URL': 'https://s3.example.com',
            'AWS_S3_REGION_NAME': 'eu-1', 'AWS_ACCESS_KEY_ID': 'saved-key', 'AWS_SECRET_ACCESS_KEY': 'saved-secret',
        })
        second = storage.connection
        self.assertIsNot(first, second)
        self.assertEqual(
            (storage.bucket_name, storage.endpoint_url, storage.region_name, storage.access_key, storage.secret_key),
            ('saved-bucket', 'https://s3.example.com', 'eu-1', 'saved-key', 'saved-secret'),
        )

    def test_should_keep_its_connection_while_nothing_changes(self) -> None:
        storage = InstanceS3Storage()
        self.assertIs(storage.connection, storage.connection)
