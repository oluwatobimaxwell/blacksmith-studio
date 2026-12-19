"""Where a bucket's signed links point, for the apps' egress proxy to let backends reach."""

from __future__ import annotations

from unittest import mock

from django.test import SimpleTestCase

from apps.uploads.services.bucket import Bucket


class BucketHostsTests(SimpleTestCase):
    def setUp(self) -> None:
        Bucket._HOSTS.clear()

    def test_should_name_the_hosts_of_its_put_and_read_links(self) -> None:
        bucket = Bucket(storage=mock.Mock(bucket_name='b', endpoint_url='e', custom_domain=None))
        with (
            mock.patch.object(Bucket, 'put_url', return_value='https://s3.eu.example.com/b/_?sig=1'),
            mock.patch.object(Bucket, 'get_url', return_value='https://files.example.com/_?sig=2'),
        ):
            self.assertEqual(bucket.hosts(), frozenset({'s3.eu.example.com', 'files.example.com'}))
            bucket.hosts()
            self.assertEqual(Bucket.put_url.call_count, 1)
