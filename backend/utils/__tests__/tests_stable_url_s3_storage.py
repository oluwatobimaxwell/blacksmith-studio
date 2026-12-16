from unittest import mock

from django.core.cache import cache
from django.test import SimpleTestCase, override_settings

from utils.storages.stable_url_s3_storage import StableUrlS3Storage


@override_settings(CACHES={'default': {'BACKEND': 'django.core.cache.backends.locmem.LocMemCache'}})
class StableUrlS3StorageTests(SimpleTestCase):
    def setUp(self) -> None:
        cache.clear()
        self.storage = StableUrlS3Storage(bucket_name='b', querystring_auth=True, querystring_expire=3600)
        signed = iter(f'https://s3/b/a.jpg?sig={n}' for n in range(10))
        patcher = mock.patch('storages.backends.s3.S3Storage.url', side_effect=lambda *a, **k: next(signed))
        self.sign = patcher.start()
        self.addCleanup(patcher.stop)

    def test_should_hand_out_the_same_link_while_it_is_valid(self) -> None:
        self.assertEqual(self.storage.url('a.jpg'), self.storage.url('a.jpg'))
        self.assertEqual(self.sign.call_count, 1)

    def test_should_keep_each_file_its_own_link(self) -> None:
        self.assertNotEqual(self.storage.url('a.jpg'), self.storage.url('b.jpg'))

    def test_should_sign_afresh_when_asked_for_something_particular(self) -> None:
        self.storage.url('a.jpg')
        self.storage.url('a.jpg', parameters={'ResponseContentDisposition': 'attachment'})
        self.assertEqual(self.sign.call_count, 2)
