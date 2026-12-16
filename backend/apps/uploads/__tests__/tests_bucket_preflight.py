"""Asking the bucket, as a browser would, whether the app may upload to it."""

from __future__ import annotations

from unittest import mock

from django.test import SimpleTestCase

from apps.uploads.services import Bucket

APP = 'https://studio.acme.dev'


class BucketPreflightTests(SimpleTestCase):
    def _lets(self, *, status: int = 200, headers: dict) -> bool:
        storage = mock.MagicMock(bucket_name='b')
        storage.connection.meta.client.generate_presigned_url.return_value = 'https://bucket.test/b/key?sig'
        answer = mock.MagicMock(ok=status < 400, headers=headers)
        with mock.patch('apps.uploads.services.bucket.requests.options', return_value=answer):
            return Bucket(storage).lets_upload_from(APP)

    def test_should_take_a_storage_that_allows_every_origin(self) -> None:
        self.assertTrue(self._lets(headers={'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,PUT'}))

    def test_should_take_a_storage_that_names_the_app(self) -> None:
        self.assertTrue(self._lets(headers={'Access-Control-Allow-Origin': APP, 'Access-Control-Allow-Methods': 'PUT'}))

    def test_should_refuse_a_storage_that_names_another_origin_or_answers_forbidden(self) -> None:
        self.assertFalse(self._lets(headers={'Access-Control-Allow-Origin': 'https://else.dev', 'Access-Control-Allow-Methods': 'PUT'}))
        self.assertFalse(self._lets(status=403, headers={}))
